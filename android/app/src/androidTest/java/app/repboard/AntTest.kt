package app.repboard

import android.os.Handler
import android.os.Looper
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit

/** Runs on a device that has Garmin's ANT+ services but no ANT+ radio, such as an emulator. */
@RunWith(AndroidJUnit4::class)
class AntTest {
    private fun until(look: Boolean): String {
        val got = LinkedBlockingQueue<JSONObject>(); val main = Handler(Looper.getMainLooper())
        val ant = Ant(InstrumentationRegistry.getInstrumentation().targetContext, { t, s -> if (t == "ant") got.add(JSONObject(s)) }, { _, _ -> })
        main.post { ant.check() }
        val first = got.poll(40, TimeUnit.SECONDS)!!
        assumeTrue(first.getBoolean("plugins") && first.getBoolean("radio") && !first.getBoolean("built") && !first.getBoolean("stick"))
        main.post { if (look) ant.look(true) else ant.watch(setOf(12345)) }
        val end = System.currentTimeMillis() + 90_000; var state = ""
        while (state.isEmpty() && System.currentTimeMillis() < end) state = got.poll(1, TimeUnit.SECONDS)?.getString("state") ?: ""
        main.post { ant.close() }
        return state
    }
    @Test fun searchReportsMissingRadio() = assertEquals("none", until(true))
    @Test fun savedSensorReportsMissingRadio() = assertEquals("none", until(false))
}
