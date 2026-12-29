package app.repboard

import java.net.ServerSocket
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit.SECONDS
import kotlin.concurrent.thread
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class RokuTest {
    /** Answers one request like the Roku's own control service does. */
    private fun ecp(reply: String, asked: LinkedBlockingQueue<String>, then: () -> Unit = {}): ServerSocket = ServerSocket(0).also { s ->
        thread(isDaemon = true) { runCatching { while (true) s.accept().use { c -> asked.add(c.getInputStream().bufferedReader().readLine()); then(); c.getOutputStream().write(reply.toByteArray()) } } }
    }

    @Test fun `reads answers from a Roku and from nothing else`() {
        val ok = "HTTP/1.1 200 OK\r\nCache-Control: max-age=3600\r\nST: roku:ecp\r\nLocation: http://192.0.2.9:8060/\r\n\r\n"
        assertEquals("192.0.2.7", Roku.located(ok, "192.0.2.7"))
        assertEquals("", Roku.located(ok.replace("roku:ecp", "upnp:rootdevice"), "192.0.2.7"))
        assertEquals("Ann's TV", Roku.tag("<a><user-device-name>Ann&apos;s TV</user-device-name><model-name>X</model-name></a>", "user-device-name", "model-name"))
        assertEquals("X", Roku.tag("<a><user-device-name></user-device-name><model-name>X</model-name></a>", "user-device-name", "model-name"))
    }

    @Test fun `opens the channel, then exchanges lines`() {
        val free = ServerSocket(0).use { it.localPort }; val asked = LinkedBlockingQueue<String>(); val got = LinkedBlockingQueue<String>()
        val e = ecp("HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n", asked) {
            val s = ServerSocket(free); thread(isDaemon = true) { val c = s.accept(); val r = c.getInputStream().bufferedReader(); got.add(r.readLine()); c.getOutputStream().write("{\"t\":\"status\",\"n\":\"é\"}\n{\"t\":".toByteArray()); c.getOutputStream().write("\"x\"}\n".toByteArray()); got.add(r.readLine()); c.close(); s.close() }
        }
        val up = LinkedBlockingQueue<String>(); val back = LinkedBlockingQueue<String>()
        val l = Roku(free, e.localPort).Line("127.0.0.1", { u, x -> up.add("$u $x") }, { back.add(it) })
        assertEquals("true ", up.poll(8, SECONDS)); assertEquals("POST /launch/dev HTTP/1.1", asked.poll(1, SECONDS)); assertEquals("""{"t":"hello"}""", got.poll(5, SECONDS))
        assertEquals("""{"t":"status","n":"é"}""", back.poll(5, SECONDS)); assertEquals("""{"t":"x"}""", back.poll(5, SECONDS))
        val big = """{"d":"${"a".repeat(300_000)}"}"""; l.send(big); assertEquals(big, got.poll(5, SECONDS)); assertEquals("false lost", up.poll(5, SECONDS)); e.close()
    }

    @Test fun `says what to do when the channel is missing`() {
        val free = ServerSocket(0).use { it.localPort }; val up = LinkedBlockingQueue<String>(); val e = ecp("HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n", LinkedBlockingQueue())
        Roku(free, e.localPort).Line("127.0.0.1", { _, x -> up.add(x) }, {}); assertTrue(up.poll(8, SECONDS)!!.startsWith("Add the Repboard channel")); e.close()
    }
}
