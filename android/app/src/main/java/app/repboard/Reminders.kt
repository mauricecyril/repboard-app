package app.repboard

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONArray

private const val SHOW = "app.repboard.REMIND"
private const val CHANNEL = "workouts"

/** Workout reminders. The page works out the times, and Android rings them even when the app is closed. */
object Reminders {
    private const val MOST = 60
    private fun prefs(c: Context) = c.getSharedPreferences("reminders", Context.MODE_PRIVATE)
    fun allowed(c: Context) = NotificationManagerCompat.from(c).areNotificationsEnabled()
    fun keep(c: Context, json: String) { if (prefs(c).getString("list", "") == json) return; prefs(c).edit().putString("list", json).apply(); schedule(c, json) }
    private fun ring(c: Context, i: Int, flags: Int, fill: Intent.() -> Unit = {}) = PendingIntent.getBroadcast(c, i, Intent(c, ReminderReceiver::class.java).setAction(SHOW).apply(fill), flags or PendingIntent.FLAG_IMMUTABLE)

    fun schedule(c: Context, json: String = prefs(c).getString("list", "[]").orEmpty()) {
        val alarms = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager; val l = runCatching { JSONArray(json) }.getOrDefault(JSONArray()); val now = System.currentTimeMillis()
        for (i in 0 until MOST) {
            ring(c, i, PendingIntent.FLAG_NO_CREATE)?.let { alarms.cancel(it); it.cancel() }
            val n = l.optJSONObject(i) ?: continue; val at = n.optLong("at"); if (at <= now) continue
            // A few minutes either way is fine for a workout, so this needs no exact-alarm permission.
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, ring(c, i, PendingIntent.FLAG_UPDATE_CURRENT) { putExtra("title", n.optString("title")); putExtra("text", n.optString("text")) })
        }
    }
    fun show(c: Context, title: String, text: String) {
        if (!allowed(c)) return
        if (Build.VERSION.SDK_INT >= 26) (c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(NotificationChannel(CHANNEL, c.getString(R.string.reminders), NotificationManager.IMPORTANCE_DEFAULT))
        val open = PendingIntent.getActivity(c, 0, Intent(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val n = NotificationCompat.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_note).setColor(0xFFD3222A.toInt()).setContentTitle(title).setContentText(text).setStyle(NotificationCompat.BigTextStyle().bigText(text)).setContentIntent(open).setAutoCancel(true).build()
        try { NotificationManagerCompat.from(c).notify(title.hashCode(), n) } catch (e: SecurityException) { /* permission was taken away */ }
    }
}

/** Rings a reminder, and sets them all again after a restart, an update or a clock change. */
class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        if (i.action == SHOW) Reminders.show(c, i.getStringExtra("title") ?: return, i.getStringExtra("text").orEmpty())
        else if (i.action in setOf(Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED, Intent.ACTION_TIME_CHANGED)) Reminders.schedule(c)
    }
}
