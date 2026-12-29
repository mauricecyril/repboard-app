package app.repboard

import java.net.InetSocketAddress
import java.net.URI
import org.java_websocket.WebSocket
import org.java_websocket.client.WebSocketClient
import org.java_websocket.drafts.Draft_6455
import org.java_websocket.exceptions.InvalidDataException
import org.java_websocket.framing.CloseFrame
import org.java_websocket.handshake.ClientHandshake
import org.java_websocket.handshake.ServerHandshake
import org.java_websocket.handshake.ServerHandshakeBuilder
import org.java_websocket.server.WebSocketServer

private const val MAX_MESSAGE = 512 * 1024
internal fun draft() = Draft_6455(emptyList(), listOf(org.java_websocket.protocols.Protocol("")), MAX_MESSAGE)

/** Runs on the TV. Phones on the same network connect here and send workouts and remote presses. */
class LinkServer(private val ready: (port: Int) -> Unit, private val message: (String) -> Unit) :
    WebSocketServer(InetSocketAddress(0), 1, listOf(draft())) {
    init { isReuseAddr = true; connectionLostTimeout = 20; isDaemon = true }

    /** Web pages always send an Origin header and the Repboard app never does, so browsers are turned away. */
    override fun onWebsocketHandshakeReceivedAsServer(c: WebSocket, d: org.java_websocket.drafts.Draft, r: ClientHandshake): ServerHandshakeBuilder {
        if (r.hasFieldValue("Origin")) throw InvalidDataException(CloseFrame.POLICY_VALIDATION, "Browsers are not allowed")
        return super.onWebsocketHandshakeReceivedAsServer(c, d, r)
    }
    override fun onStart() = ready(port)
    override fun onOpen(c: WebSocket, h: ClientHandshake) { if (connections.size > 8) c.close() else message("""{"t":"hello"}""") }
    override fun onMessage(c: WebSocket, m: String) = message(m)
    override fun onClose(c: WebSocket, code: Int, reason: String?, remote: Boolean) = Unit
    override fun onError(c: WebSocket?, e: Exception) = Unit
}

/** Runs on the phone. */
class LinkClient(uri: URI, private val state: (Boolean) -> Unit, private val message: (String) -> Unit) : WebSocketClient(uri, draft(), null, 5000) {
    init { connectionLostTimeout = 20; isDaemon = true }
    override fun onOpen(h: ServerHandshake) = state(true)
    override fun onMessage(m: String) = message(m)
    override fun onClose(code: Int, reason: String?, remote: Boolean) = state(false)
    override fun onError(e: Exception) = Unit
}
