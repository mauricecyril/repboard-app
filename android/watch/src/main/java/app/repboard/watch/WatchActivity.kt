package app.repboard.watch

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.LinearLayout
import android.widget.TextView

/** One screen: the heart rate, who is listening, and Start or Stop. */
class WatchActivity : Activity() {
    private lateinit var rate: TextView
    private lateinit var info: TextView
    private lateinit var name: TextView
    private lateinit var go: TextView
    private val musts = buildList { add(if (Build.VERSION.SDK_INT >= 36) "android.permission.health.READ_HEART_RATE" else Manifest.permission.BODY_SENSORS); if (Build.VERSION.SDK_INT >= 31) { add(Manifest.permission.BLUETOOTH_ADVERTISE); add(Manifest.permission.BLUETOOTH_CONNECT) } }

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        val dp = resources.displayMetrics.density
        fun label(size: Float, bold: Boolean = false, color: Int = Color.WHITE) = TextView(this).apply { textSize = size; setTextColor(color); gravity = Gravity.CENTER; if (bold) typeface = Typeface.create("sans-serif-medium", Typeface.BOLD) }
        name = label(13f, true, Color.rgb(0xff, 0xd0, 0x1f)); rate = label(46f, true); info = label(12f, false, Color.rgb(0xc9, 0xce, 0xd4))
        go = label(16f, true).apply { minHeight = (48 * dp).toInt(); setPadding((30 * dp).toInt(), 0, (30 * dp).toInt(), 0); isFocusable = true; setOnClickListener { press() } }
        setContentView(LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setBackgroundColor(Color.BLACK); setPadding((22 * dp).toInt(), (8 * dp).toInt(), (22 * dp).toInt(), (8 * dp).toInt())
            for (v in listOf(name, rate, info)) addView(v, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
            addView(go, LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { topMargin = (8 * dp).toInt() })
        })
    }
    private fun press() {
        if (BeatService.on) { startService(Intent(this, BeatService::class.java).setAction(BeatService.STOP)); return }
        if (ok()) begin() else requestPermissions((musts + if (Build.VERSION.SDK_INT >= 33) listOf(Manifest.permission.POST_NOTIFICATIONS) else emptyList()).toTypedArray(), 1)
    }
    private fun ok() = musts.all { checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }
    private fun begin() { startForegroundService(Intent(this, BeatService::class.java)) }
    override fun onRequestPermissionsResult(code: Int, p: Array<out String>, r: IntArray) { if (ok()) begin() else { BeatService.state = BeatService.State.DENIED; draw() } }
    override fun onStart() { super.onStart(); BeatService.watcher = { runOnUiThread { draw() } }; draw() }
    override fun onStop() { BeatService.watcher = null; super.onStop() }
    private fun draw() {
        val s = BeatService.state; val on = BeatService.on
        name.text = BeatService.code(this)
        rate.text = if (BeatService.bpm > 0) "${BeatService.bpm}" else "--"
        info.setText(when (s) { BeatService.State.READY -> R.string.ready; BeatService.State.DENIED -> R.string.denied; BeatService.State.NO_BLUETOOTH -> R.string.nobt; BeatService.State.CANNOT_SEND -> R.string.nosend
            BeatService.State.SHARING -> if (BeatService.bpm > 0) R.string.sharing else R.string.wearing; BeatService.State.LOOKING -> R.string.looking })
        go.setText(if (on) R.string.stop else R.string.start)
        go.background = GradientDrawable().apply { cornerRadius = 100 * resources.displayMetrics.density; setColor(if (on) Color.rgb(0x3a, 0x3e, 0x45) else Color.rgb(0xd3, 0x22, 0x2a)) }
    }
}
