package app.repboard

import android.content.Context
import android.os.Handler
import android.os.Looper
import java.net.InetSocketAddress
import java.net.URI
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicInteger
import org.java_websocket.WebSocket
import org.java_websocket.drafts.Draft
import org.java_websocket.exceptions.InvalidDataException
import org.java_websocket.framing.CloseFrame
import org.java_websocket.handshake.ClientHandshake
import org.java_websocket.handshake.ServerHandshake
import org.java_websocket.handshake.ServerHandshakeBuilder
import org.java_websocket.client.WebSocketClient
import org.java_websocket.server.WebSocketServer
import org.json.JSONArray
import org.json.JSONObject

/** Finds other Repboard devices and carries text to and from them. Every device both listens and connects. */
class Sync(context: Context, name: String, private val tell: (JSONObject) -> Unit) {
    private val main = Handler(Looper.getMainLooper())
    private val discovery = Discovery(context, SYNC_TYPE)
    private val ids = AtomicInteger()
    private val open = ConcurrentHashMap<Int, WebSocket>()
    private var found = listOf<Discovery.Found>()
    @Volatile private var over = false

    private val server = object : WebSocketServer(InetSocketAddress(0), 1, listOf(draft())) {
        init { isReuseAddr = true; connectionLostTimeout = 20; isDaemon = true }
        /** Web pages always send an Origin header and Repboard never does, so browsers are turned away. */
        override fun onWebsocketHandshakeReceivedAsServer(c: WebSocket, d: Draft, r: ClientHandshake): ServerHandshakeBuilder {
            if (r.hasFieldValue("Origin")) throw InvalidDataException(CloseFrame.POLICY_VALIDATION, "Browsers are not allowed")
            return super.onWebsocketHandshakeReceivedAsServer(c, d, r)
        }
        override fun onStart() { val p = port; main.post { if (!over) discovery.announce(name, p) } }
        override fun onOpen(c: WebSocket, h: ClientHandshake) { if (connections.size > 8) { c.close(); return }; val id = ids.incrementAndGet(); c.setAttachment(id); up(id, c, false, "") }
        override fun onMessage(c: WebSocket, m: String) { c.getAttachment<Int?>()?.let { heard(it, m) } }
        override fun onClose(c: WebSocket, code: Int, reason: String?, remote: Boolean) { c.getAttachment<Int?>()?.let { down(it, "") } }
        override fun onError(c: WebSocket?, e: Exception) = Unit
    }
    init {
        server.start()
        discovery.start { l -> found = l; say("peers") { put("list", JSONArray(l.map { it.name })) } }
    }
    private fun say(type: String, more: JSONObject.() -> Unit) { if (!over) tell(JSONObject().put("t", type).apply(more)) }
    private fun up(id: Int, c: WebSocket, out: Boolean, peer: String) { open[id] = c; say("open") { put("c", id).put("out", out).put("peer", peer) } }
    private fun heard(id: Int, m: String) = say("msg") { put("c", id).put("d", m) }
    private fun down(id: Int, peer: String) { open.remove(id); say("close") { put("c", id).put("peer", peer) } }

    fun open(peer: String) {
        val t = found.firstOrNull { it.name == peer }; if (t == null) { say("close") { put("c", 0).put("peer", peer) }; return }
        val id = ids.incrementAndGet()
        object : WebSocketClient(URI("ws://${t.host}:${t.port}/"), draft(), null, 5000) {
            init { connectionLostTimeout = 20; isDaemon = true }
            override fun onOpen(h: ServerHandshake) = up(id, this, true, peer)
            override fun onMessage(m: String) = heard(id, m)
            override fun onClose(code: Int, reason: String?, remote: Boolean) = down(id, peer)
            override fun onError(e: Exception) = Unit
        }.connect()
    }
    fun send(c: Int, text: String) { open[c]?.runCatching { if (isOpen) send(text) } }
    fun close(c: Int) { open[c]?.runCatching { close() } }
    fun stop() { over = true; discovery.withdraw(); discovery.stop(); open.values.forEach { it.runCatching { close() } }; Thread { server.runCatching { stop(500) } }.start() }
}
