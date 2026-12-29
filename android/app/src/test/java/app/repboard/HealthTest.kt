package app.repboard

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class HealthTest {
    @Test fun `an openScale measurement becomes a weigh-in`() {
        val o = weighIn(1_700_000_000_000, """[{"identity":"builtin.weight","unit":"kg","value":81.25},{"identity":"builtin.body_fat","unit":"%","value":20.5}]""")!!
        assertEquals(81.25, o.getDouble("kg"), 0.001); assertEquals(20.5, o.getDouble("fat"), 0.001); assertEquals("2023-11-14T22:13:20.000Z", o.getString("at"))
        assertEquals(20.0, weighIn(0, """[{"identity":"builtin.weight","unit":"kg","value":80},{"identity":"builtin.body_fat","unit":"kg","value":16}]""")!!.getDouble("fat"), 0.001)
        assertNull(weighIn(0, """[{"identity":"builtin.water","value":55}]""")); assertNull(weighIn(0, "oops")); assertNull(weighIn(0, null))
    }
    @Test fun `every other measurement goes along`() {
        val all = weighIn(0, """[{"identity":"builtin.weight","unit":"kg","value":80},{"identity":"ble.segmental.impedance.left_arm_20k","name":"Left arm","unit":"Ohm","value":312.4},{"identity":"user.grip","name":"Grip","unit":"kg","value":45},{"identity":"builtin.comment","unit":"","text":"hi"}]""")!!.getJSONArray("all")
        assertEquals(2, all.length()); assertEquals(312.4, all.getJSONObject(0).getDouble("value"), 0.001); assertEquals("Grip", all.getJSONObject(1).getString("name"))
    }
    @Test fun `long heart rate records are thinned and start at zero`() {
        val l = thin((0L until 3600).map { 10_000 + it * 1000 to 120L }, 10_000)
        assertEquals(600, l.length()); assertEquals("[0,120]", l.getJSONArray(0).toString()); assertEquals("[6,120]", l.getJSONArray(1).toString())
    }
    @Test fun `heart rate messages use one or two bytes`() {
        assertEquals(142, readRate(byteArrayOf(6, 142.toByte()))); assertEquals(300, readRate(byteArrayOf(1, 0x2c, 1))); assertEquals(0, readRate(byteArrayOf(1, 5))); assertEquals(0, readRate(null))
    }
    @Test fun `a watch that changed its address is found by a unique name`() {
        val w = mapOf("AA" to "vivosmart 5", "BB" to "Polar", "CC" to "Polar", "repboard:K7Q2" to "Pixel K7Q2")
        assertEquals("AA", match("AA", "", w, emptySet())); assertEquals("AA", match("ZZ", "vivosmart 5", w, emptySet())); assertNull(match("ZZ", "vivosmart 5", w, setOf("AA")))
        assertNull(match("ZZ", "Polar", w, emptySet())); assertEquals("repboard:K7Q2", match("repboard:K7Q2", "x", w, emptySet())); assertNull(match("repboard:AAAA", "Polar", w, emptySet()))
    }
    @Test fun `ANT+ sensors are told apart from Bluetooth ones`() {
        assertEquals(12345, antNumber("ant:12345")); assertNull(antNumber("AA:BB:CC:DD:EE:FF")); assertNull(antNumber("repboard:K7Q2")); assertNull(antNumber("ant:0")); assertNull(antNumber("ant:x"))
    }
    @Test fun `two PineTimes get different labels`() {
        assertEquals("PineTime A1B2", label("InfiniTime", "D3:11:22:33:A1:B2", null)); assertEquals("PineTime 0C4D", label("InfiniTime", "d3:11:22:33:0c:4d", null))
        assertEquals("Polar H10", label("Polar H10", "AA:BB:CC:DD:EE:FF", null)); assertEquals("Pixel K7Q2", label("Pixel", "AA:BB:CC:DD:EE:FF", "K7Q2")); assertEquals("Heart rate sensor", label("", "AA", null))
    }
    @Test fun readsBodyCompositionAndImpedance() {
        val o = weighIn(0, """[{"identity":"builtin.weight","value":80.0,"unit":"KG"},{"identity":"builtin.muscle","value":40.0,"unit":"KG"},{"identity":"builtin.water","value":55.0,"unit":"PERCENT"},{"identity":"builtin.impedance","value":512.0,"unit":"OHM"},{"identity":"builtin.lbm","value":64.0}]""")!!
        assertEquals(50.0, o.getDouble("muscle"), 0.01); assertEquals(55.0, o.getDouble("water"), 0.01); assertEquals(512.0, o.getDouble("ohm"), 0.01); assertEquals(64.0, o.getDouble("lean"), 0.01)
    }
}
