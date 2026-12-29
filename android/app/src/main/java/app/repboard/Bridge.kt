package app.repboard

import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.view.WindowManager
import android.webkit.JavascriptInterface
import java.net.URI
import java.util.Locale
import org.json.JSONArray
import org.json.JSONObject

/** Everything the web app can ask of the device. Calls arrive on a WebView thread, so work moves to the main one. */
class Bridge(private val act: MainActivity, private val tv: Boolean) {
    private val main = Handler(Looper.getMainLooper())
    private val discovery = Discovery(act)
    private val cast = CastLink(act, { s, n -> link(s, n) }, { emitText("msg", it) })
    private var server: LinkServer? = null
    private var client: LinkClient? = null
    private var target: Discovery.Found? = null
    private var retries = 0
    private val roku = Roku()
    private var box: Roku.Line? = null
    private var boxed: Pair<String, String>? = null
    private var apps = listOf<Discovery.Found>()
    private var casts = listOf<Pair<String, String>>()
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private val health = if (tv) null else Health(act, ::emit)
    private val pulse = Pulse(act, ::emit)
    private var sync: Sync? = null
    private val remindGate = act.registerForActivityResult(androidx.activity.result.contract.ActivityResultContracts.RequestPermission()) { told(true) }
    private fun told(asked: Boolean) = emit("remind", JSONObject().put("ok", Reminders.allowed(act)).put("asked", asked).toString())

    init { tts = TextToSpeech(act) { ttsReady = it == TextToSpeech.SUCCESS; if (ttsReady) runCatching { tts?.language = Locale.getDefault() } } }

    private fun emit(type: String, literal: String) { main.post { act.run("window.__rep&&__rep(${JSONObject.quote(type)},$literal)") } }
    /** Text from the network is always passed as a quoted string, never as code. */
    private fun emitText(type: String, text: String) = emit(type, JSONObject.quote(text))
    private fun link(state: String, name: String, error: String = "") = emit("link", JSONObject().put("state", state).put("name", name).put("error", error).toString())
    private fun list() = emit("tvs", JSONArray().apply {
        apps.forEach { put(JSONObject().put("id", "app:" + it.name).put("name", it.name).put("kind", "app")) }
        casts.forEach { put(JSONObject().put("id", "cast:" + it.first).put("name", it.second).put("kind", "cast")) }
        roku.list().forEach { put(JSONObject().put("id", "roku:" + it.first).put("name", it.second).put("kind", "roku")) }
    }.toString())
    private fun ui(f: () -> Unit) { main.post(f) }

    @JavascriptInterface fun isTv() = tv
    @JavascriptInterface fun device(): String = Settings.Global.getString(act.contentResolver, Settings.Global.DEVICE_NAME)?.takeIf { it.isNotBlank() } ?: Build.MODEL
    @JavascriptInterface fun speak(s: String) = ui { if (ttsReady) tts?.speak(s.take(200), TextToSpeech.QUEUE_FLUSH, null, "rep") }
    @JavascriptInterface fun speakRate(r: Double) = ui { if (ttsReady) tts?.setSpeechRate(r.toFloat().coerceIn(0.5f, 2f)) }
    @JavascriptInterface fun buzz(ms: Int) = ui {
        @Suppress("DEPRECATION") val v = act.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        if (v?.hasVibrator() == true) { val d = ms.coerceIn(1, 1000).toLong(); if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(d, VibrationEffect.DEFAULT_AMPLITUDE)) else @Suppress("DEPRECATION") v.vibrate(d) }
    }
    @JavascriptInterface fun keepAwake(on: Boolean) = ui { if (on) act.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) else act.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) }

    /* TV side */
    @JavascriptInterface fun startHost() = ui {
        if (!tv || server != null) return@ui
        server = LinkServer({ port -> ui { discovery.announce(device(), port) } }, { emitText("host", it) }).also { it.start() }
    }
    @JavascriptInterface fun hostSend(json: String) { server?.runCatching { broadcast(json) } }

    /* Phone side */
    @JavascriptInterface fun scan(on: Boolean) = ui {
        if (tv) return@ui
        if (on) { discovery.start { apps = it; list() }; cast.scan { r -> casts = r.map { it.id to it.name }; list() }; roku.scan { ui { list() } } } else { discovery.stop(); cast.stop(); roku.stop() }
    }
    @JavascriptInterface fun connect(id: String) = ui {
        if (id.startsWith("cast:")) { drop(); cast.select(id.removePrefix("cast:")); return@ui }
        if (id.startsWith("roku:")) {
            val t = roku.list().firstOrNull { "roku:" + it.first == id }; drop(); if (cast.connected) cast.end()
            if (t == null) link("off", "", "That Roku is no longer on the network.") else { boxed = t; retries = 0; toRoku(t) }
            return@ui
        }
        val t = apps.firstOrNull { "app:" + it.name == id }
        if (t == null) link("off", "", "That TV is no longer on the network.") else { drop(); if (cast.connected) cast.end(); target = t; retries = 0; open(t) }
    }
    private fun open(t: Discovery.Found) {
        client?.let { it.runCatching { close() } }
        link("connecting", t.name)
        var mine: LinkClient? = null
        mine = LinkClient(URI("ws://${t.host}:${t.port}/"), { up -> ui { if (client === mine) if (up) { retries = 0; link("on", t.name) } else lost(t) } }, { m -> if (client === mine) emitText("msg", m) })
        client = mine; mine.connect()
    }
    private fun toRoku(t: Pair<String, String>) {
        link("connecting", t.second)
        var mine: Roku.Line? = null
        // A line reports from its own thread, and only after this one has moved on.
        mine = roku.Line(t.first, { up, error -> ui { if (box === mine) if (up) { retries = 0; link("on", t.second) } else { box = null; if (error == "lost") again(t) else { boxed = null; link("off", "", error) } } } }, { m -> ui { if (box === mine) emitText("msg", m) } })
        box = mine
    }
    private fun again(t: Pair<String, String>) {
        if (boxed != t) return
        if (retries++ < 5) { link("connecting", t.second); main.postDelayed({ if (boxed == t && box == null) toRoku(t) }, 800L * retries) }
        else { boxed = null; link("off", "", "Lost the connection to ${t.second}.") }
    }
    /** The TV keeps the class running, so a dropped connection is retried quietly for a while. */
    private fun lost(t: Discovery.Found) {
        client = null
        if (target !== t) return
        if (retries++ < 5) { link("connecting", t.name); main.postDelayed({ if (target === t && client == null) open(t) }, 800L * retries) }
        else link("off", "", "Lost the connection to ${t.name}.")
    }
    fun resume() { val t = target; if (t != null && client == null) { retries = 0; open(t) }; val b = boxed; if (b != null && box == null) { retries = 0; toRoku(b) } }
    private fun drop() { boxed = null; box?.close(); box = null; target = null; client?.runCatching { close() }; client = null }
    @JavascriptInterface fun disconnect() = ui { drop(); if (cast.connected) cast.end(); link("off", "") }
    @JavascriptInterface fun linkSend(json: String) = ui { if (cast.connected) cast.send(json) else box?.send(json) ?: client?.runCatching { if (isOpen) send(json) } }
    @JavascriptInterface fun setCastId(id: String) = ui {
        if (id.isNotEmpty() && !id.matches(Regex("[0-9A-F]{8}"))) return@ui
        act.getSharedPreferences("cast", Context.MODE_PRIVATE).edit().putString("id", id).apply()
        if (!tv) cast.prepare()
    }
    /** Opens the phone's own screen mirroring. The name of that screen differs between makers. */
    @JavascriptInterface fun mirror() = ui {
        val tries = listOf(Intent("android.settings.CAST_SETTINGS"), Intent("com.samsung.wfd.LAUNCH_WFD_PICKER_DLG"), Intent(Settings.ACTION_DISPLAY_SETTINGS))
        tries.any { runCatching { act.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.isSuccess }
    }

    /* Scales and health apps */
    @JavascriptInterface fun healthCheck() = ui { health?.check() }
    @JavascriptInterface fun scaleAsk() = ui { health?.askScale() }
    @JavascriptInterface fun connectAsk(read: Boolean, write: Boolean) = ui { health?.askConnect(read, write, false) }
    @JavascriptInterface fun heartAsk() = ui { health?.askConnect(false, false, true) }
    @JavascriptInterface fun bodyPull(scale: String, connect: Boolean) = ui { health?.pullBody(scale, connect) }
    @JavascriptInterface fun connectWrite(json: String) = ui { health?.write(json) }
    @JavascriptInterface fun healthAsk(names: String) = ui { health?.askFor(names) }
    @JavascriptInterface fun healthPull(meals: Boolean, others: Boolean) = ui { health?.pullMore(meals, others) }
    @JavascriptInterface fun healthSend(json: String) = ui { health?.send(json) }
    @JavascriptInterface fun heartPull(json: String) = ui { health?.pullHeart(json) }

    @JavascriptInterface fun saveFile(name: String, mime: String, text: String) = ui { act.save(name, mime, text.toByteArray()) }
    @JavascriptInterface fun saveBytes(name: String, mime: String, base64: String) = ui { runCatching { act.save(name, mime, android.util.Base64.decode(base64, android.util.Base64.DEFAULT)) } }
    @JavascriptInterface fun mediaKey(k: String) = ui {
        val code = when (k) { "next" -> android.view.KeyEvent.KEYCODE_MEDIA_NEXT; "prev" -> android.view.KeyEvent.KEYCODE_MEDIA_PREVIOUS; else -> android.view.KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE }
        val am = act.getSystemService(android.media.AudioManager::class.java)
        for (a in intArrayOf(android.view.KeyEvent.ACTION_DOWN, android.view.KeyEvent.ACTION_UP)) runCatching { am.dispatchMediaKeyEvent(android.view.KeyEvent(a, code)) }
    }
    @JavascriptInterface fun calendarAdd(title: String, text: String, from: Double, to: Double) = ui {
        val i = android.content.Intent(android.content.Intent.ACTION_INSERT).setData(android.provider.CalendarContract.Events.CONTENT_URI).putExtra(android.provider.CalendarContract.Events.TITLE, title).putExtra(android.provider.CalendarContract.Events.DESCRIPTION, text)
            .putExtra(android.provider.CalendarContract.EXTRA_EVENT_BEGIN_TIME, from.toLong()).putExtra(android.provider.CalendarContract.EXTRA_EVENT_END_TIME, to.toLong())
        runCatching { act.startActivity(i) }.onFailure { android.widget.Toast.makeText(act, R.string.no_calendar, android.widget.Toast.LENGTH_LONG).show() }
    }
    @JavascriptInterface fun printPage(title: String) = ui { act.print(title) }

    /* Live heart rate */
    @JavascriptInterface fun pulseScan(on: Boolean) = ui { pulse.look(on) }
    @JavascriptInterface fun antCheck() = ui { pulse.ant.check() }
    @JavascriptInterface fun pulseWatch(json: String) = ui { pulse.watch(json) }

    /* Sync between devices. The page does the pairing and encryption, so this only carries text. */
    @JavascriptInterface fun syncStart(name: String) = ui { if (sync == null) sync = Sync(act, name) { emit("sync", it.toString()) } }
    @JavascriptInterface fun syncOpen(peer: String) = ui { sync?.open(peer) }
    @JavascriptInterface fun syncSend(c: Int, text: String) { sync?.send(c, text) }
    @JavascriptInterface fun syncClose(c: Int) { sync?.close(c) }
    @JavascriptInterface fun syncStop() = ui { sync?.stop(); sync = null }

    /* Workout reminders */
    @JavascriptInterface fun remind(json: String) = ui { if (!tv) Reminders.keep(act, json) }
    @JavascriptInterface fun remindCheck() = ui { told(false) }
    @JavascriptInterface fun remindAsk() = ui { if (Build.VERSION.SDK_INT >= 33 && !Reminders.allowed(act)) runCatching { remindGate.launch(android.Manifest.permission.POST_NOTIFICATIONS) } else told(true) }

    fun destroy() { sync?.stop(); sync = null; pulse.close(); health?.close(); discovery.withdraw(); discovery.stop(); cast.stop(); roku.stop(); drop(); server?.let { s -> Thread { s.runCatching { stop(500) } }.start() }; server = null; tts?.shutdown() }
}
