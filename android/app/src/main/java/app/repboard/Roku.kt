package app.repboard

import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.NetworkInterface
import java.net.Socket
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.LinkedBlockingQueue
import kotlin.concurrent.thread

private const val GROUP = "239.255.255.250"
private const val MAX = 1 shl 20

/** Finds Roku TVs and players, opens the Repboard channel on them and talks to it. desktop/roku.cjs does the same. */
class Roku(private val port: Int = 8765, private val ecp: Int = 8060) {
    private val found = ConcurrentHashMap<String, String>()
    @Volatile private var search: DatagramSocket? = null

    /** Host and name of every Roku that answered. */
    fun list(): List<Pair<String, String>> = found.entries.map { it.key to it.value }.sortedBy { it.second }

    fun scan(changed: () -> Unit) {
        stop(); found.clear()
        val s = runCatching { DatagramSocket() }.getOrNull() ?: return
        search = s
        thread(isDaemon = true) {
            val ask = "M-SEARCH * HTTP/1.1\r\nHost: $GROUP:1900\r\nMan: \"ssdp:discover\"\r\nMX: 2\r\nST: roku:ecp\r\n\r\n".toByteArray()
            // A phone can have mobile data and Wi-Fi at once, so the question goes out on every local network.
            while (!s.isClosed) {
                for (a in locals()) runCatching { DatagramSocket(InetSocketAddress(a, 0)).also { answers(it, changed) }.send(DatagramPacket(ask, ask.size, InetAddress.getByName(GROUP), 1900)) }
                runCatching { Thread.sleep(4000) }
            }
        }
    }
    private fun locals(): List<InetAddress> = runCatching { NetworkInterface.getNetworkInterfaces().toList().filter { it.isUp && !it.isLoopback && it.supportsMulticast() }.flatMap { it.inetAddresses.toList() }.filter { it is java.net.Inet4Address } }.getOrDefault(emptyList())
    private fun answers(s: DatagramSocket, changed: () -> Unit) {
        s.soTimeout = 3500
        thread(isDaemon = true) {
            val p = DatagramPacket(ByteArray(2048), 2048)
            s.use { runCatching { while (true) { p.length = 2048; s.receive(p); hear(String(p.data, 0, p.length), p.address.hostAddress.orEmpty(), changed) } } }
        }
    }
    private fun hear(text: String, from: String, changed: () -> Unit) {
        val host = located(text, from)
        if (host.isEmpty() || search == null || found.putIfAbsent(host, "Roku") != null) return
        thread(isDaemon = true) { found[host] = tag(ask("GET", host, "/query/device-info", ecp).second, "user-device-name", "friendly-device-name", "model-name").ifEmpty { "Roku" }.take(60); changed() }
    }
    fun stop() { search?.close(); search = null }

    /** One open line to a Roku. `state(up, error)` and `message(text)` are called from other threads. */
    inner class Line(private val host: String, private val state: (Boolean, String) -> Unit, private val message: (String) -> Unit) {
        @Volatile private var over = false
        @Volatile private var sock: Socket? = null
        private val out = LinkedBlockingQueue<String>(600)

        init { thread(isDaemon = true) { run() } }

        fun send(s: String) { if (sock != null && !over) out.offer(s) }
        fun close() { over = true; runCatching { sock?.close() }; out.offer("") }
        private fun end(error: String) { if (over) return; close(); state(false, error) }

        private fun run() {
            var asked = false; var tries = 0
            while (!over) {
                val s = Socket()
                if (runCatching { s.connect(InetSocketAddress(host, port), 3000) }.isSuccess) {
                    if (over) { s.close(); return }
                    s.tcpNoDelay = true; s.keepAlive = true; sock = s; out.clear(); out.offer("{\"t\":\"hello\"}")
                    thread(isDaemon = true) { runCatching { val o = s.getOutputStream(); while (!over) { val x = out.take(); if (x.isNotEmpty()) o.write((x + "\n").toByteArray()) } } }
                    state(true, "")
                    runCatching { read(s.getInputStream()) }
                    end("lost"); return
                }
                runCatching { s.close() }
                if (!asked) {
                    asked = true
                    val code = ask("POST", host, "/launch/dev", ecp).first
                    when {
                        code == 404 -> { end("Add the Repboard channel to this Roku first. The Roku guide has the steps."); return }
                        code == 0 -> { end("That Roku did not answer. Check that it is on and on the same Wi-Fi."); return }
                        code >= 400 -> { end("This Roku does not let apps open channels. Open Repboard on the Roku, then tap it here again."); return }
                    }
                }
                if (++tries > 20) { end("Repboard did not open on the Roku. Open it there, then tap it here again."); return }
                runCatching { Thread.sleep(1000) }
            }
        }
        private fun read(i: InputStream) {
            val buf = ByteArray(16384); val line = ByteArrayOutputStream()
            while (!over) {
                val n = i.read(buf); if (n < 0) return
                for (k in 0 until n) if (buf[k] == 10.toByte()) { if (line.size() > 0) message(line.toString("UTF-8")); line.reset() } else { line.write(buf[k].toInt()); if (line.size() > MAX) return }
            }
        }
    }

    companion object {
        /** Only an address of the Roku that answered, never one it names for somebody else. */
        fun located(text: String, from: String): String =
            if (text.startsWith("HTTP/1.1 200", true) && Regex("^ST:\\s*roku:ecp", setOf(RegexOption.IGNORE_CASE, RegexOption.MULTILINE)).containsMatchIn(text) && from.matches(Regex("\\d+\\.\\d+\\.\\d+\\.\\d+"))) from else ""
        fun tag(xml: String, vararg names: String): String {
            for (n in names) Regex("<$n>([^<]+)</$n>").find(xml)?.let { return it.groupValues[1].replace("&apos;", "'").replace("&quot;", "\"").replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&").trim() }
            return ""
        }
        /** A plain request to the Roku itself. The app allows no other unencrypted web traffic, so this uses a socket. */
        fun ask(method: String, host: String, path: String, port: Int): Pair<Int, String> = runCatching {
            Socket().use { s ->
                s.connect(InetSocketAddress(host, port), 4000); s.soTimeout = 4000
                s.getOutputStream().write("$method $path HTTP/1.1\r\nHost: $host:$port\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".toByteArray())
                val o = ByteArrayOutputStream(); val b = ByteArray(8192); val i = s.getInputStream()
                // Some Roku models keep the line open after the answer, so a time-out ends it too.
                runCatching { while (o.size() < 60000) { val n = i.read(b); if (n < 0) break; o.write(b, 0, n); if (done(o.toString("UTF-8"))) break } }
                val t = o.toString("UTF-8"); (t.split(" ").getOrNull(1)?.toIntOrNull() ?: 0) to t.substringAfter("\r\n\r\n", "")
            }
        }.getOrDefault(0 to "")
        private fun done(t: String): Boolean { val at = t.indexOf("\r\n\r\n"); if (at < 0) return false; val n = Regex("(?i)content-length:\\s*(\\d+)").find(t.substring(0, at))?.groupValues?.get(1)?.toIntOrNull() ?: return false; return t.substring(at + 4).toByteArray().size >= n }
    }
}
