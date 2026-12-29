package app.repboard

import android.content.Context
import androidx.core.content.ContextCompat
import androidx.mediarouter.media.MediaRouteSelector
import androidx.mediarouter.media.MediaRouter
import com.google.android.gms.cast.CastMediaControlIntent
import com.google.android.gms.cast.framework.CastContext
import com.google.android.gms.cast.framework.CastSession
import com.google.android.gms.cast.framework.OptionsProvider
import com.google.android.gms.cast.framework.SessionManagerListener

const val CAST_NAMESPACE = "urn:x-cast:app.repboard"
fun castId(c: Context): String = c.getSharedPreferences("cast", Context.MODE_PRIVATE).getString("id", "").orEmpty()

class CastOptions : OptionsProvider {
    override fun getCastOptions(c: Context): com.google.android.gms.cast.framework.CastOptions =
        com.google.android.gms.cast.framework.CastOptions.Builder()
            .setReceiverApplicationId(castId(c).ifEmpty { CastMediaControlIntent.DEFAULT_MEDIA_RECEIVER_APPLICATION_ID })
            .setStopReceiverApplicationWhenEndingSession(true).build()
    override fun getAdditionalSessionProviders(c: Context) = null
}

/** Google Cast for Chromecasts that cannot install apps. It stays off until a Cast app ID is set. */
class CastLink(private val context: Context, private val state: (String, String) -> Unit, private val message: (String) -> Unit) {
    private var cast: CastContext? = null
    private var session: CastSession? = null
    private var routes: MediaRouter.Callback? = null
    private val router by lazy { MediaRouter.getInstance(context) }

    private val listener = object : SessionManagerListener<CastSession> {
        override fun onSessionStarting(s: CastSession) = state("connecting", s.castDevice?.friendlyName ?: "Chromecast")
        override fun onSessionStarted(s: CastSession, id: String) = up(s)
        override fun onSessionResumed(s: CastSession, suspended: Boolean) = up(s)
        override fun onSessionStartFailed(s: CastSession, e: Int) = down()
        override fun onSessionResumeFailed(s: CastSession, e: Int) = down()
        override fun onSessionEnded(s: CastSession, e: Int) = down()
        override fun onSessionSuspended(s: CastSession, r: Int) = down()
        override fun onSessionEnding(s: CastSession) = Unit
        override fun onSessionResuming(s: CastSession, id: String) = Unit
    }
    private fun up(s: CastSession) {
        session = s
        runCatching { s.setMessageReceivedCallbacks(CAST_NAMESPACE) { _, _, m -> message(m) } }
        state("on", s.castDevice?.friendlyName ?: "Chromecast")
    }
    private fun down() { session = null; state("off", "") }

    val connected get() = session != null
    fun prepare(done: () -> Unit = {}) {
        val id = castId(context); if (id.isEmpty()) return
        cast?.let { it.setReceiverApplicationId(id); done(); return }
        runCatching {
            CastContext.getSharedInstance(context, ContextCompat.getMainExecutor(context)).addOnSuccessListener {
                cast = it; it.setReceiverApplicationId(id); it.sessionManager.addSessionManagerListener(listener, CastSession::class.java); done()
            }
        }
    }
    fun scan(changed: (List<MediaRouter.RouteInfo>) -> Unit) = prepare {
        stop()
        val sel = MediaRouteSelector.Builder().addControlCategory(CastMediaControlIntent.categoryForCast(castId(context))).build()
        fun push() = changed(router.routes.filter { it.matchesSelector(sel) && !it.isDefault && it.isEnabled })
        val cb = object : MediaRouter.Callback() {
            override fun onRouteAdded(r: MediaRouter, i: MediaRouter.RouteInfo) = push()
            override fun onRouteRemoved(r: MediaRouter, i: MediaRouter.RouteInfo) = push()
            override fun onRouteChanged(r: MediaRouter, i: MediaRouter.RouteInfo) = push()
        }
        routes = cb; router.addCallback(sel, cb, MediaRouter.CALLBACK_FLAG_REQUEST_DISCOVERY); push()
    }
    fun stop() { routes?.let { router.removeCallback(it) }; routes = null }
    fun select(id: String) = router.routes.firstOrNull { it.id == id }?.let { router.selectRoute(it) }
    fun send(json: String) { session?.runCatching { sendMessage(CAST_NAMESPACE, json) } }
    fun end() { cast?.sessionManager?.endCurrentSession(true) }
}
