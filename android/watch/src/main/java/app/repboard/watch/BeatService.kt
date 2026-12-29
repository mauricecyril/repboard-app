package app.repboard.watch

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.bluetooth.BluetoothGattServer
import android.bluetooth.BluetoothGattServerCallback
import android.bluetooth.BluetoothGattService
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.ParcelUuid
import android.os.PowerManager
import android.os.SystemClock
import java.util.UUID

/** The standard heart rate message. Bits 1 and 2 of the flags say the watch can tell when it is off the wrist, and whether it is on now. */
fun packet(bpm: Int, worn: Boolean) = byteArrayOf(if (worn) 0x06 else 0x04, bpm.coerceIn(0, 255).toByte())

/**
 * Makes the watch look like an ordinary Bluetooth heart rate strap. It reads the sensor itself instead of starting an
 * exercise, so a workout being recorded in another app keeps going.
 */
@SuppressLint("MissingPermission")
class BeatService : Service(), SensorEventListener {
    private val main = Handler(Looper.getMainLooper())
    private val sensors by lazy { getSystemService(SENSOR_SERVICE) as SensorManager }
    private val bt by lazy { getSystemService(BLUETOOTH_SERVICE) as BluetoothManager }
    private var wake: PowerManager.WakeLock? = null
    private var server: BluetoothGattServer? = null
    private var rate: BluetoothGattCharacteristic? = null
    private val listeners = LinkedHashSet<BluetoothDevice>()
    private var at = 0L

    override fun onBind(i: Intent?): IBinder? = null
    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        if (i?.action == STOP) { stopSelf(); return START_NOT_STICKY }
        val n = note()
        try { if (Build.VERSION.SDK_INT >= 34) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH) else startForeground(1, n) } catch (e: Exception) { state = State.DENIED; changed(); stopSelf(); return START_NOT_STICKY }
        if (server == null) begin()
        return START_NOT_STICKY
    }
    private fun note(): Notification {
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("beat", getString(R.string.channel), NotificationManager.IMPORTANCE_LOW))
        return Notification.Builder(this, "beat").setSmallIcon(R.drawable.beat).setContentTitle(getString(R.string.channel)).setOngoing(true)
            .setContentIntent(PendingIntent.getActivity(this, 0, Intent(this, WatchActivity::class.java), PendingIntent.FLAG_IMMUTABLE)).build()
    }
    private fun begin() {
        val a = bt.adapter
        if (a == null || !a.isEnabled) { fail(State.NO_BLUETOOTH); return }
        val s = runCatching { bt.openGattServer(this, calls) }.getOrNull(); if (s == null) { fail(State.CANNOT_SEND); return }
        server = s
        val c = BluetoothGattCharacteristic(RATE, BluetoothGattCharacteristic.PROPERTY_NOTIFY, 0).apply { addDescriptor(BluetoothGattDescriptor(CONFIG, BluetoothGattDescriptor.PERMISSION_READ or BluetoothGattDescriptor.PERMISSION_WRITE)) }
        rate = c
        s.addService(BluetoothGattService(SERVICE, BluetoothGattService.SERVICE_TYPE_PRIMARY).apply { addCharacteristic(c); addCharacteristic(BluetoothGattCharacteristic(PLACE, BluetoothGattCharacteristic.PROPERTY_READ, BluetoothGattCharacteristic.PERMISSION_READ)) })
        @SuppressLint("WakelockTimeout") // Held only while sharing is on. Stop, or four hours, ends it.
        wake = (getSystemService(POWER_SERVICE) as PowerManager).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "repboard:beat").apply { acquire(LIMIT) }
        val h = sensors.getDefaultSensor(Sensor.TYPE_HEART_RATE); if (h == null) { fail(State.DENIED); return }
        if (!sensors.registerListener(this, h, SensorManager.SENSOR_DELAY_NORMAL)) { fail(State.DENIED); return }
        state = State.LOOKING; on = true; changed(); main.post(beat); main.postDelayed({ stopSelf() }, LIMIT)
    }
    private fun fail(s: State) { state = s; changed(); stopSelf() }

    /** The sensor reports changes only, so the last reading is sent again each second while it is still current. */
    private val beat = object : Runnable { override fun run() {
        if (bpm > 0 && SystemClock.elapsedRealtime() - at > 20_000) { bpm = 0; changed() }
        if (bpm > 0) send(packet(bpm, true))
        main.postDelayed(this, 1000)
    } }
    private fun send(b: ByteArray) {
        val s = server ?: return; val c = rate ?: return
        for (d in listeners.toList()) runCatching { if (Build.VERSION.SDK_INT >= 33) s.notifyCharacteristicChanged(d, c, false, b) else @Suppress("DEPRECATION") { c.value = b; s.notifyCharacteristicChanged(d, c, false) } }
    }
    override fun onSensorChanged(e: SensorEvent) {
        val v = e.values[0].toInt()
        // A reading without skin contact is a guess, so it is dropped.
        if (e.accuracy == SensorManager.SENSOR_STATUS_NO_CONTACT || e.accuracy == SensorManager.SENSOR_STATUS_UNRELIABLE || v !in 25..250) return
        bpm = v; at = SystemClock.elapsedRealtime(); changed()
    }
    override fun onAccuracyChanged(s: Sensor?, a: Int) { if (a == SensorManager.SENSOR_STATUS_NO_CONTACT) { bpm = 0; changed() } }

    private fun advertise(short: Boolean = false) {
        val a = bt.adapter?.bluetoothLeAdvertiser; if (a == null) { fail(State.CANNOT_SEND); return }
        runCatching { a.stopAdvertising(ads) }; plain = short
        val set = AdvertiseSettings.Builder().setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY).setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_HIGH).setConnectable(true).build()
        val id = ParcelUuid(SERVICE)
        val data = AdvertiseData.Builder().addServiceUuid(id).build()
        // Sent separately because one Bluetooth advert holds only 31 bytes. A long watch name does not fit beside the code.
        val more = AdvertiseData.Builder().addServiceData(id, code(this).toByteArray(Charsets.US_ASCII)).setIncludeDeviceName(!short).build()
        runCatching { a.startAdvertising(set, data, more, ads) }.onFailure { fail(State.CANNOT_SEND) }
    }
    private var plain = false
    private val ads = object : AdvertiseCallback() { override fun onStartFailure(e: Int) { main.post { if (server == null) return@post; if (e == ADVERTISE_FAILED_DATA_TOO_LARGE && !plain) advertise(true) else if (e != ADVERTISE_FAILED_ALREADY_STARTED && listeners.isEmpty()) fail(State.CANNOT_SEND) } } }

    private val calls = object : BluetoothGattServerCallback() {
        override fun onServiceAdded(status: Int, s: BluetoothGattService) { main.post { if (server != null) advertise() } }
        // Some watches stop advertising once a phone connects. Starting again lets a second screen join.
        override fun onConnectionStateChange(d: BluetoothDevice, status: Int, now: Int) { main.post { if (server == null) return@post; if (now == BluetoothProfile.STATE_DISCONNECTED) listeners.remove(d); count(); advertise(plain) } }
        override fun onCharacteristicReadRequest(d: BluetoothDevice, id: Int, offset: Int, c: BluetoothGattCharacteristic) { server?.sendResponse(d, id, if (c.uuid == PLACE) BluetoothGatt.GATT_SUCCESS else BluetoothGatt.GATT_READ_NOT_PERMITTED, 0, byteArrayOf(2)) }
        override fun onDescriptorReadRequest(d: BluetoothDevice, id: Int, offset: Int, x: BluetoothGattDescriptor) { server?.sendResponse(d, id, BluetoothGatt.GATT_SUCCESS, 0, if (d in listeners) BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE else BluetoothGattDescriptor.DISABLE_NOTIFICATION_VALUE) }
        override fun onDescriptorWriteRequest(d: BluetoothDevice, id: Int, x: BluetoothGattDescriptor, prep: Boolean, reply: Boolean, offset: Int, v: ByteArray?) {
            if (reply) server?.sendResponse(d, id, BluetoothGatt.GATT_SUCCESS, 0, v)
            main.post { if (v?.firstOrNull()?.toInt() == 1) listeners.add(d) else listeners.remove(d); count() }
        }
    }
    private fun count() { state = if (listeners.isEmpty()) State.LOOKING else State.SHARING; changed() }

    override fun onDestroy() {
        main.removeCallbacksAndMessages(null); sensors.unregisterListener(this)
        runCatching { bt.adapter?.bluetoothLeAdvertiser?.stopAdvertising(ads) }; server?.runCatching { listeners.forEach { cancelConnection(it) }; close() }; server = null
        wake?.takeIf { it.isHeld }?.release(); on = false; bpm = 0; if (state == State.LOOKING || state == State.SHARING) state = State.READY; changed(); super.onDestroy()
    }

    enum class State { READY, LOOKING, SHARING, DENIED, NO_BLUETOOTH, CANNOT_SEND }
    companion object {
        const val STOP = "stop"; private const val LIMIT = 4 * 3600_000L
        val SERVICE: UUID = UUID.fromString("0000180d-0000-1000-8000-00805f9b34fb"); val RATE: UUID = UUID.fromString("00002a37-0000-1000-8000-00805f9b34fb")
        val PLACE: UUID = UUID.fromString("00002a38-0000-1000-8000-00805f9b34fb"); val CONFIG: UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")
        // The screen and the service run in one process, so plain fields are enough.
        var on = false; var bpm = 0; var state = State.READY; var watcher: (() -> Unit)? = null
        private fun changed() { watcher?.invoke() }
        /** Four letters or digits that name this watch in the phone's list. */
        fun code(c: Context): String = c.getSharedPreferences("beat", Context.MODE_PRIVATE).let { p -> p.getString("code", null) ?: CharArray(4) { "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".random() }.concatToString().also { p.edit().putString("code", it).apply() } }
    }
}
