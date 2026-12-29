package app.repboard

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.ParcelUuid
import androidx.activity.result.contract.ActivityResultContracts
import java.util.UUID
import org.json.JSONArray
import org.json.JSONObject

/** Reads the standard Bluetooth heart rate measurement: one byte, or two when the first flag is set. */
fun readRate(b: ByteArray?): Int = when {
    b == null || b.size < 2 -> 0
    b[0].toInt() and 1 == 0 -> b[1].toInt() and 0xff
    b.size < 3 -> 0
    else -> (b[1].toInt() and 0xff) or ((b[2].toInt() and 0xff) shl 8)
}

/** Which saved sensor a nearby device is. Many watches change their address, so a name only one saved sensor has also counts. */
fun match(id: String, name: String, wanted: Map<String, String>, taken: Set<String>): String? = when {
    id in wanted -> id
    id.startsWith(WATCH) || name.isEmpty() -> null
    else -> wanted.filter { it.value == name }.keys.singleOrNull()?.takeIf { it !in taken && !it.startsWith(WATCH) }
}
const val WATCH = "repboard:"

/** What the list calls a sensor. Every PineTime has the same name, so the end of its address, which it shows under About, tells two apart. */
fun label(name: String, address: String, code: String?): String = when {
    isPine(name) -> "PineTime " + address.replace(":", "").takeLast(4).uppercase()
    else -> name.ifEmpty { "Heart rate sensor" } + (code?.let { " $it" } ?: "")
}
fun isPine(name: String) = name.startsWith("InfiniTime") || name.startsWith("Pinetime", ignoreCase = true)

/** Listens to several heart rate sensors at once: Bluetooth ones here, ANT+ ones through [Ant]. Both end up in one list. */
@SuppressLint("MissingPermission")
class Pulse(private val act: MainActivity, private val emit: (String, String) -> Unit) {
    private val main = Handler(Looper.getMainLooper())
    private val manager = act.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    private val adapter = manager?.adapter
    private val needs = if (Build.VERSION.SDK_INT >= 31) arrayOf(Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT) else arrayOf(Manifest.permission.ACCESS_FINE_LOCATION)
    private val gate = act.registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { if (allowed()) update() else { looking = false; say("denied") } }
    private var looking = false
    private var scanning = 0
    private var wanted = mapOf<String, String>()
    private val found = LinkedHashMap<String, String>()
    private val links = HashMap<String, Link>()

    val ant = Ant(act, emit, ::list)

    private fun allowed() = needs.all { act.checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }
    private fun say(state: String) = emit("pulse", JSONObject().put("state", state).toString())

    fun look(on: Boolean) {
        looking = on; found.clear(); ant.look(on)
        if (on) { if (adapter == null) { say("none"); return }; if (!allowed()) { gate.launch(needs); return }; if (!adapter.isEnabled) { say("off"); return }; say("ok") }
        update()
    }
    fun watch(json: String) {
        val l = runCatching { JSONArray(json) }.getOrNull() ?: return
        val all = (0 until minOf(l.length(), 8)).associate { val o = l.getJSONObject(it); o.getString("id") to o.optString("name") }
        ant.watch(all.keys.mapNotNull(::antNumber).toSet()); wanted = all.filterKeys { !it.startsWith(ANT) }
        links.keys.filter { it !in wanted }.forEach { links.remove(it)?.close() }
        update()
    }
    /** Scans only while something is missing. Android blocks apps that start and stop scans too often, so mode changes are rare. */
    private fun update() {
        val a = adapter ?: return; if (!allowed() || !a.isEnabled) { scanning = 0; return }
        shared()
        val want = if (looking) 2 else if (wanted.keys.any { it !in links }) 1 else 0
        if (want == scanning) return
        val s = a.bluetoothLeScanner ?: return
        if (scanning != 0) runCatching { s.stopScan(seen) }
        scanning = want
        if (want != 0) runCatching { s.startScan(listOf(ScanFilter.Builder().setServiceUuid(ParcelUuid(SERVICE)).build()), ScanSettings.Builder().setScanMode(if (want == 2) ScanSettings.SCAN_MODE_LOW_LATENCY else ScanSettings.SCAN_MODE_BALANCED).build(), seen) }.onFailure { scanning = 0 }
    }
    /** A PineTime takes one connection and goes quiet once another app, such as Gadgetbridge, has it. Android lets apps on the same phone share that connection. */
    private fun shared() = runCatching { manager?.getConnectedDevices(BluetoothProfile.GATT) }.getOrNull().orEmpty().forEach { d ->
        val name = runCatching { d.name }.getOrNull() ?: ""
        if (d.address in wanted) { if (d.address !in links) links[d.address] = Link(d.address, d) } else if (looking && isPine(name)) list(d.address, label(name, d.address, null))
    }
    private val seen = object : ScanCallback() {
        override fun onScanResult(type: Int, r: ScanResult) { main.post { near(r) } }
        override fun onScanFailed(code: Int) { main.post { scanning = 0; main.postDelayed({ update() }, 8000) } }
    }
    private fun near(r: ScanResult) {
        if (scanning == 0) return
        // The Repboard watch app adds a short code, so two watches of the same model stay apart.
        val code = r.scanRecord?.getServiceData(ParcelUuid(SERVICE))?.takeIf { it.size == 4 }?.toString(Charsets.US_ASCII)?.takeIf { c -> c.all { it.isLetterOrDigit() } }
        val name = r.scanRecord?.deviceName ?: runCatching { r.device.name }.getOrNull() ?: ""
        val id = if (code != null) WATCH + code else r.device.address
        match(id, name, wanted, links.keys)?.let { if (it !in links) links[it] = Link(it, r.device); update() }
        if (looking && match(id, name, wanted, emptySet()) == null) list(id, label(name, r.device.address, code))
    }
    private fun list(id: String, label: String) {
        if (found.put(id, label) != label) emit("sensors", JSONArray().apply { found.forEach { (k, v) -> put(JSONObject().put("id", k).put("name", v)) } }.toString())
    }

    private inner class Link(val id: String, d: BluetoothDevice) : BluetoothGattCallback() {
        private var live = true
        private var up = false
        /** InfiniTime sends a heart rate only when it changes, and 0 when it loses the pulse. */
        private var onChange = false
        private val gatt: BluetoothGatt? = runCatching { d.connectGatt(act, false, this, BluetoothDevice.TRANSPORT_LE) }.getOrNull()
        init { main.postDelayed({ if (live && !up) lost() }, 20_000) }
        fun close() { live = false; gatt?.runCatching { disconnect(); close() } }
        private fun lost() { if (!live) return; close(); if (onChange) send(0); if (links[id] === this) links.remove(id); main.postDelayed({ update() }, 1000) }
        override fun onConnectionStateChange(g: BluetoothGatt, status: Int, state: Int) { if (state == BluetoothProfile.STATE_CONNECTED) main.post { if (live) g.discoverServices() } else if (state == BluetoothProfile.STATE_DISCONNECTED) main.post { lost() } }
        override fun onServicesDiscovered(g: BluetoothGatt, status: Int) { main.post {
            val c = g.getService(SERVICE)?.getCharacteristic(RATE); val d = c?.getDescriptor(CONFIG)
            if (!live) return@post
            if (c == null || d == null) { lost(); return@post }
            onChange = g.getService(MOTION) != null
            g.setCharacteristicNotification(c, true)
            if (Build.VERSION.SDK_INT >= 33) g.writeDescriptor(d, BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE) else @Suppress("DEPRECATION") { d.value = BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE; g.writeDescriptor(d) }
        } }
        private fun rate(b: ByteArray?) { val v = readRate(b); if (v > 0 || onChange) { up = true; send(v) } }
        private fun send(v: Int) = emit("rate", JSONObject().put("id", id).put("bpm", v).put("hold", onChange).toString())
        override fun onDescriptorWrite(g: BluetoothGatt, d: BluetoothGattDescriptor, status: Int) { if (status == BluetoothGatt.GATT_SUCCESS) up = true }
        override fun onCharacteristicChanged(g: BluetoothGatt, c: BluetoothGattCharacteristic, v: ByteArray) = rate(v)
        @Deprecated("Android 12 and older") override fun onCharacteristicChanged(g: BluetoothGatt, c: BluetoothGattCharacteristic) { if (Build.VERSION.SDK_INT < 33) @Suppress("DEPRECATION") rate(c.value) }
    }
    fun close() { looking = false; ant.close(); wanted = emptyMap(); links.values.forEach { it.close() }; links.clear(); update() }
    companion object {
        /** InfiniTime's own motion service, which marks a PineTime. */
        val MOTION: UUID = UUID.fromString("00030000-78fc-48fe-8e23-433b3a1942d0")
        val SERVICE: UUID = UUID.fromString("0000180d-0000-1000-8000-00805f9b34fb"); val RATE: UUID = UUID.fromString("00002a37-0000-1000-8000-00805f9b34fb"); val CONFIG: UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")
    }
}
