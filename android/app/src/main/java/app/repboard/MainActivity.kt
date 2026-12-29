package app.repboard

import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.os.SystemClock
import android.view.Gravity
import android.view.KeyEvent
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.webkit.ValueCallback
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.addCallback
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader

private var lastCrash = -60_001L
private const val HOST = "appassets.androidplatform.net"

class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private lateinit var bridge: Bridge
    private var failed = false
    private var saving: ByteArray? = null
    private var choosing: ValueCallback<Array<Uri>>? = null
    /** The user picks where an export goes, such as Downloads or Drive. */
    private val saver = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val bytes = saving; saving = null; val to = r.data?.data
        if (r.resultCode == RESULT_OK && to != null && bytes != null) Thread { val ok = runCatching { contentResolver.openOutputStream(to, "wt")!!.use { it.write(bytes) } }.isSuccess; runOnUiThread { Toast.makeText(this, if (ok) R.string.saved else R.string.not_saved, Toast.LENGTH_LONG).show() } }.start()
    }
    private val chooser = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r -> choosing?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(r.resultCode, r.data)); choosing = null }
    private var asking: PermissionRequest? = null
    /** Android asks the first time the user records a sound. */
    private val mic = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok -> asking?.let { if (ok) it.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) else it.deny() }; asking = null }
    /** Android's own print window, which can also save a PDF. */
    fun print(title: String) {
        val m = getSystemService(PRINT_SERVICE) as? android.print.PrintManager ?: return
        runCatching { m.print(title, web.createPrintDocumentAdapter(title), android.print.PrintAttributes.Builder().build()) }
    }
    fun save(name: String, mime: String, bytes: ByteArray) {
        saving = bytes
        runCatching { saver.launch(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name)) }.onFailure { saving = null; Toast.makeText(this, R.string.not_saved, Toast.LENGTH_LONG).show() }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        val tv = packageManager.hasSystemFeature(PackageManager.FEATURE_LEANBACK) || (resources.configuration.uiMode and Configuration.UI_MODE_TYPE_MASK) == Configuration.UI_MODE_TYPE_TELEVISION
        bridge = Bridge(this, tv)
        val loader = WebViewAssetLoader.Builder().setDomain(HOST).addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        web = WebView(this).apply {
            setBackgroundColor(Color.rgb(0x17, 0x19, 0x1c))
            settings.javaScriptEnabled = true; settings.domStorageEnabled = true; settings.mediaPlaybackRequiresUserGesture = false
            settings.allowFileAccess = false; settings.allowContentAccess = false; settings.setSupportZoom(false)
            settings.textZoom = 100
            isVerticalScrollBarEnabled = false; overScrollMode = WebView.OVER_SCROLL_NEVER
            // Only the bundled app ever loads here, so the bridge is never exposed to another site.
            addJavascriptInterface(bridge, "RepNative")
            webChromeClient = object : WebChromeClient() {
                /** Only the bundled app may use the microphone, and nothing else. */
                override fun onPermissionRequest(r: PermissionRequest) {
                    if (r.origin.host != HOST || r.resources.none { it == PermissionRequest.RESOURCE_AUDIO_CAPTURE }) { r.deny(); return }
                    if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { r.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE)); return }
                    asking?.deny(); asking = r; mic.launch(android.Manifest.permission.RECORD_AUDIO)
                }
                override fun onPermissionRequestCanceled(r: PermissionRequest) { if (asking == r) asking = null }
                override fun onShowFileChooser(v: WebView, done: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                    choosing?.onReceiveValue(null); choosing = done
                    // Phones label CSV and JSON files in different ways, so every file can be picked and the app checks what is inside.
                    return runCatching { chooser.launch(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")) }.onFailure { choosing = null }.isSuccess
                }
            }
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest) = loader.shouldInterceptRequest(r.url)
                override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                    if (r.url.host == HOST) return false
                    if (r.url.scheme == "https") runCatching { startActivity(Intent(Intent.ACTION_VIEW, r.url as Uri)) }
                    return true
                }
                override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean {
                    // Recover once from a crash or low memory. If it keeps failing, say why instead of looping on a blank screen.
                    val now = SystemClock.elapsedRealtime()
                    if (now - lastCrash > 60_000) { lastCrash = now; recreate() } else { failed = true; setContentView(TextView(this@MainActivity).apply {
                        text = "Repboard could not start its screen. Update Android System WebView in the Play Store, then open Repboard again."; textSize = 20f; gravity = Gravity.CENTER; setTextColor(Color.WHITE); setBackgroundColor(Color.rgb(0x17, 0x19, 0x1c)); setPadding(64, 64, 64, 64)
                    }) }
                    return true
                }
            }
        }
        val frame = FrameLayout(this).apply { setBackgroundColor(Color.rgb(0x17, 0x19, 0x1c)); addView(web, MATCH_PARENT, MATCH_PARENT) }
        setContentView(frame)
        ViewCompat.setOnApplyWindowInsetsListener(frame) { v, i ->
            val b = i.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
            v.setPadding(b.left, b.top, b.right, b.bottom); WindowInsetsCompat.CONSUMED
        }
        onBackPressedDispatcher.addCallback(this) {
            if (failed) { finish(); return@addCallback }
            web.evaluateJavascript("!!(window.__back&&__back())") { if (it != "true") { isEnabled = false; onBackPressedDispatcher.onBackPressed(); isEnabled = true } }
        }
        web.loadUrl("https://$HOST/assets/www/index.html")
        web.requestFocus()
    }

    fun run(js: String) { if (!isDestroyed) web.evaluateJavascript(js, null) }

    /** Media buttons on TV remotes reach the player as ordinary key events. */
    override fun dispatchKeyEvent(e: KeyEvent): Boolean {
        val key = when (e.keyCode) {
            KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE, KeyEvent.KEYCODE_MEDIA_PLAY, KeyEvent.KEYCODE_MEDIA_PAUSE -> "MediaPlayPause"
            KeyEvent.KEYCODE_MEDIA_NEXT, KeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> "MediaTrackNext"
            KeyEvent.KEYCODE_MEDIA_PREVIOUS, KeyEvent.KEYCODE_MEDIA_REWIND -> "MediaTrackPrevious"
            else -> return super.dispatchKeyEvent(e)
        }
        if (e.action == KeyEvent.ACTION_DOWN && e.repeatCount == 0) run("window.dispatchEvent(new KeyboardEvent('keydown',{key:'$key'}))")
        return true
    }

    override fun onResume() { super.onResume(); web.onResume(); bridge.resume() }
    override fun onStop() { super.onStop(); web.onPause() }
    override fun onDestroy() { bridge.destroy(); (web.parent as? FrameLayout)?.removeView(web); web.destroy(); super.onDestroy() }
}
