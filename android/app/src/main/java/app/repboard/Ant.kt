package app.repboard

import android.content.Context
import android.hardware.usb.UsbManager
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import com.dsi.ant.plugins.antplus.pcc.AntPlusHeartRatePcc
import com.dsi.ant.plugins.antplus.pcc.AntPlusHeartRatePcc.DataState
import com.dsi.ant.plugins.antplus.pcc.MultiDeviceSearch
import com.dsi.ant.plugins.antplus.pcc.defines.DeviceState
import com.dsi.ant.plugins.antplus.pcc.defines.DeviceType
import com.dsi.ant.plugins.antplus.pcc.defines.RequestAccessResult
import com.dsi.ant.plugins.antplus.pccbase.PccReleaseHandle
import java.util.EnumSet
import org.json.JSONObject

const val ANT = "ant:"
/** The device number in a saved ANT+ sensor id, or null for any other sensor. */
fun antNumber(id: String): Int? = if (id.startsWith(ANT)) id.removePrefix(ANT).toIntOrNull()?.takeIf { it > 0 } else null

/**
 * Listens to ANT+ heart rate sensors through Garmin's own ANT+ services, which hold the ANT+ network key.
 * They reach the radio inside some phones, or an ANT+ USB stick.
 */
class Ant(context: Context, private val emit: (String, String) -> Unit, private val found: (String, String) -> Unit) {
    private val app = context.applicationContext
    private val main = Handler(Looper.getMainLooper())
    private var looking = false
    private var search: MultiDeviceSearch? = null
    private var searchId = 0
    private var wanted = setOf<Int>()
    private val links = HashMap<Int, Link>()
    private var state = ""

    private fun has(pkg: String) = runCatching { app.packageManager.getPackageInfo(pkg, 0) }.isSuccess
    private fun builtIn() = app.packageManager.systemSharedLibraryNames?.contains("com.dsi.ant.antradio_library") == true
    private fun stick() = runCatching { (app.getSystemService(Context.USB_SERVICE) as UsbManager).deviceList.values.any { it.vendorId == 0x0fcf } }.getOrDefault(false)
    private fun ready() = has(PLUGINS) && has(RADIO)

    /** Tells the settings page which parts are in place. */
    fun check() = emit("ant", JSONObject().put("plugins", has(PLUGINS)).put("radio", has(RADIO)).put("usb", has(USB)).put("built", builtIn()).put("stick", stick()).put("state", state).toString())
    private fun say(r: RequestAccessResult?) {
        val s = when (r) {
            null, RequestAccessResult.SUCCESS -> "ok"
            RequestAccessResult.ADAPTER_NOT_DETECTED -> "none"
            RequestAccessResult.CHANNEL_NOT_AVAILABLE -> "full"
            RequestAccessResult.DEPENDENCY_NOT_INSTALLED -> "apps"
            RequestAccessResult.SEARCH_TIMEOUT, RequestAccessResult.USER_CANCELLED -> return
            else -> "failed"
        }
        if (s != state) { state = s; check() }
    }

    fun look(on: Boolean) { looking = on; stopSearch(); if (on) { state = ""; startSearch() }; check() }
    private fun stopSearch() { searchId++; search?.runCatching { close() }; search = null }
    private fun startSearch() {
        if (!looking || search != null || !ready()) return
        val mine = ++searchId
        search = runCatching {
            MultiDeviceSearch(app, EnumSet.of(DeviceType.HEARTRATE), object : MultiDeviceSearch.SearchCallbacks {
                override fun onSearchStarted(s: MultiDeviceSearch.RssiSupport?) { main.post { if (mine == searchId) say(null) } }
                override fun onDeviceFound(d: com.dsi.ant.plugins.antplus.pccbase.MultiDeviceSearch.MultiDeviceSearchResult) {
                    val n = d.antDeviceNumber
                    main.post { if (mine == searchId && looking) found(ANT + n, "ANT+ heart rate $n") }
                }
                override fun onSearchStopped(r: RequestAccessResult?) { main.post { if (mine == searchId) { search = null; say(r ?: RequestAccessResult.OTHER_FAILURE); main.postDelayed({ if (mine == searchId) startSearch() }, 5000) } } }
            })
        }.getOrElse { say(RequestAccessResult.OTHER_FAILURE); null }
    }

    fun watch(numbers: Set<Int>) {
        wanted = numbers
        links.keys.filter { it !in wanted }.forEach { links.remove(it)?.close() }
        update()
    }
    private fun update() { if (wanted.isNotEmpty() && ready()) wanted.filter { it !in links }.forEach { n -> links[n] = Link(n).also { it.open() } } }

    private inner class Link(val number: Int) {
        private var live = true
        private var handle: PccReleaseHandle<AntPlusHeartRatePcc>? = null
        private var sent = 0L
        fun open() {
            handle = runCatching {
                AntPlusHeartRatePcc.requestAccess(app, number, 0, { pcc, r, _ -> main.post { got(pcc, r) } }, { s -> if (s == DeviceState.DEAD) main.post { lost(1000) } })
            }.onFailure { main.post { say(RequestAccessResult.OTHER_FAILURE); lost(10_000) } }.getOrNull()
        }
        private fun got(pcc: AntPlusHeartRatePcc?, r: RequestAccessResult) {
            if (!live) { pcc?.runCatching { releaseAccess() }; return }
            say(r)
            // A sensor that is not worn yet times out, so it is tried again soon. Anything else waits longer.
            if (r != RequestAccessResult.SUCCESS || pcc == null) { lost(if (r == RequestAccessResult.SEARCH_TIMEOUT) 1000 else 10_000); return }
            pcc.subscribeHeartRateDataEvent { _, _, bpm, _, _, data -> if (data == DataState.LIVE_DATA) main.post { rate(bpm) } }
        }
        /** ANT+ sends four messages a second. One is enough for the screen. */
        private fun rate(bpm: Int) {
            val now = SystemClock.elapsedRealtime()
            if (live && bpm > 0 && now - sent >= 900) { sent = now; emit("rate", JSONObject().put("id", ANT + number).put("bpm", bpm).toString()) }
        }
        private fun lost(wait: Long) { if (!live) return; close(); main.postDelayed({ if (links[number] === this) { links.remove(number); update() } }, wait) }
        fun close() { live = false; handle?.runCatching { close() }; handle = null }
    }
    fun close() { looking = false; stopSearch(); watch(emptySet()) }

    companion object { const val PLUGINS = "com.dsi.ant.plugins.antplus"; const val RADIO = "com.dsi.ant.service.socket"; const val USB = "com.dsi.ant.usbservice" }
}
