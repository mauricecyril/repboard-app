package app.repboard

import android.content.Context
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import android.net.wifi.WifiManager
import android.os.Handler
import android.os.Looper
import java.net.Inet6Address

const val TV_TYPE = "_repboard._tcp."
const val SYNC_TYPE = "_repsync._tcp."
private const val TRIES = 4

/** Announces this device on the local network and finds others: TVs, or devices to sync with. */
class Discovery(context: Context, private val type: String = TV_TYPE) {
    data class Found(val name: String, val host: String, val port: Int)

    private val nsd = context.getSystemService(Context.NSD_SERVICE) as NsdManager
    private val multicast = (context.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager)?.createMulticastLock("repboard")?.apply { setReferenceCounted(false) }
    private val main = Handler(Looper.getMainLooper())
    private var announced: NsdManager.RegistrationListener? = null
    private var search: NsdManager.DiscoveryListener? = null
    private val found = linkedMapOf<String, Found>()
    private val queue = ArrayDeque<Pair<NsdServiceInfo, Int>>()
    private var resolving = false

    fun announce(name: String, port: Int) {
        withdraw()
        val l = object : NsdManager.RegistrationListener {
            override fun onServiceRegistered(i: NsdServiceInfo) = Unit
            override fun onRegistrationFailed(i: NsdServiceInfo, e: Int) = Unit
            override fun onServiceUnregistered(i: NsdServiceInfo) = Unit
            override fun onUnregistrationFailed(i: NsdServiceInfo, e: Int) = Unit
        }
        announced = l
        nsd.registerService(NsdServiceInfo().apply { serviceName = name.take(60); serviceType = type; setPort(port) }, NsdManager.PROTOCOL_DNS_SD, l)
    }
    fun withdraw() { announced?.let { runCatching { nsd.unregisterService(it) } }; announced = null }

    fun start(changed: (List<Found>) -> Unit) {
        stop(); found.clear(); queue.clear(); changed(emptyList()); runCatching { multicast?.acquire() }
        val l = object : NsdManager.DiscoveryListener {
            override fun onServiceFound(i: NsdServiceInfo) { main.post { queue.add(i to 1); next(changed) } }
            override fun onServiceLost(i: NsdServiceInfo) { main.post { if (found.remove(i.serviceName) != null) changed(found.values.toList()) } }
            override fun onDiscoveryStarted(t: String) = Unit
            override fun onDiscoveryStopped(t: String) = Unit
            override fun onStartDiscoveryFailed(t: String, e: Int) = Unit
            override fun onStopDiscoveryFailed(t: String, e: Int) = Unit
        }
        search = l
        runCatching { nsd.discoverServices(type, NsdManager.PROTOCOL_DNS_SD, l) }.onFailure { search = null }
    }
    /** Older Android versions can resolve only one service at a time. */
    @Suppress("DEPRECATION")
    private fun next(changed: (List<Found>) -> Unit) {
        if (resolving) return
        val (i, n) = queue.removeFirstOrNull() ?: return
        resolving = true
        nsd.resolveService(i, object : NsdManager.ResolveListener {
            override fun onResolveFailed(s: NsdServiceInfo, e: Int) { main.post { resolving = false; if (n < TRIES) main.postDelayed({ if (search != null) { queue.add(i to n + 1); next(changed) } }, 700L * n); next(changed) } }
            override fun onServiceResolved(s: NsdServiceInfo) {
                main.post {
                    s.host?.let { h ->
                        val a = h.hostAddress.orEmpty()
                        found[s.serviceName] = Found(s.serviceName, if (h is Inet6Address) "[" + a.replace("%", "%25") + "]" else a, s.port)
                    }
                    changed(found.values.toList()); resolving = false; next(changed)
                }
            }
        })
    }
    fun stop() { search?.let { runCatching { nsd.stopServiceDiscovery(it) } }; search = null; runCatching { multicast?.release() } }
}
