package app.repboard

import android.os.Bundle
import android.widget.ScrollView
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class PrivacyActivity : ComponentActivity() {
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        val pad = (24 * resources.displayMetrics.density).toInt()
        val text = TextView(this).apply { setText(R.string.privacy); textSize = 17f; setPadding(pad, pad, pad, pad); setLineSpacing(0f, 1.25f) }
        setContentView(ScrollView(this).apply { addView(text) })
        ViewCompat.setOnApplyWindowInsetsListener(text) { v, i -> val b = i.getInsets(WindowInsetsCompat.Type.systemBars()); v.setPadding(pad + b.left, pad + b.top, pad + b.right, pad + b.bottom); i }
    }
}
