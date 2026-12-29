package app.repboard

import java.net.URI
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit.SECONDS
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class LinkTest {
    private fun host(got: LinkedBlockingQueue<String>): Pair<LinkServer, Int> {
        val port = LinkedBlockingQueue<Int>(); val s = LinkServer({ port.add(it) }, { got.add(it) }); s.start()
        return s to port.poll(5, SECONDS)!!
    }

    @Test fun `phone and TV exchange messages`() {
        val got = LinkedBlockingQueue<String>(); val (s, port) = host(got)
        val back = LinkedBlockingQueue<String>(); val up = LinkedBlockingQueue<Boolean>()
        val c = LinkClient(URI("ws://127.0.0.1:$port/"), { up.add(it) }, { back.add(it) }); c.connect()
        assertEquals(true, up.poll(5, SECONDS)); assertEquals("""{"t":"hello"}""", got.poll(5, SECONDS))
        val big = """{"t":"load","x":"${"a".repeat(120_000)}"}"""; c.send(big); assertEquals(big, got.poll(5, SECONDS))
        s.broadcast("""{"t":"idle"}"""); assertEquals("""{"t":"idle"}""", back.poll(5, SECONDS))
        s.stop(500); assertEquals(false, up.poll(5, SECONDS))
    }

    @Test fun `web pages cannot connect`() {
        val got = LinkedBlockingQueue<String>(); val (s, port) = host(got); val up = LinkedBlockingQueue<Boolean>()
        val c = LinkClient(URI("ws://127.0.0.1:$port/"), { up.add(it) }, {}); c.addHeader("Origin", "https://example.com"); c.connect()
        assertEquals(false, up.poll(5, SECONDS)); assertNull(got.poll(300, java.util.concurrent.TimeUnit.MILLISECONDS)); s.stop(500)
    }
}
