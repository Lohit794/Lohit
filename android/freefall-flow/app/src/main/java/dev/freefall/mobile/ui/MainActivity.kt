package dev.freefall.mobile.ui

import android.app.Activity
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import dev.freefall.mobile.FreefallApp
import dev.freefall.mobile.android.FreefallAccessibilityService
import dev.freefall.mobile.android.Perms
import dev.freefall.mobile.ui.Ui.margins

/** Hosts four pages (Home, History, Settings, Setup) behind a bottom tab bar. Plain framework views only. */
class MainActivity : Activity() {
    val app: FreefallApp get() = FreefallApp.instance

    private lateinit var content: FrameLayout
    private lateinit var tabs: LinearLayout
    private val tabsByName = listOf("Home","History","Settings","Setup")
    private val built = HashMap<Int,Page>()
    private var resumed = false
    private fun page(i: Int) = built.getOrPut(i) {
        when(i) {
            0 -> HomePage(this)
            1 -> HistoryPage(this)
            2 -> SettingsPage(this)
            else -> SetupPage(this)
        }
    }
    private val tabViews = ArrayList<TextView>()
    private var current = -1

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Ui.BG)
            fitsSystemWindows = true
        }
        content = FrameLayout(this)
        root.addView(content, Ui.lp(h = 0, weight = 1f))
        tabs = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setBackgroundColor(Ui.SURFACE)
            setPadding(0, Ui.dp(this@MainActivity, 4), 0, Ui.dp(this@MainActivity, 4))
        }
        root.addView(tabs, Ui.lp())
        setContentView(root)

        tabsByName.forEachIndexed { i, name ->
            val t = Ui.text(this, name, 13f, Ui.MUTED, true).apply {
                gravity = Gravity.CENTER
                setPadding(0, Ui.dp(this@MainActivity, 12), 0, Ui.dp(this@MainActivity, 12))
                setOnClickListener { show(i) }
            }
            tabViews += t
            tabs.addView(t, Ui.lp(0, weight = 1f))
        }
        show(savedInstanceState?.getInt("tab") ?: if (Perms.requiredMissing(this)) 3 else 0)
    }

    fun show(index: Int) {
        if (index == current) {
            page(index).onShow()
            return
        }
        if (current >= 0) page(current).onHide()
        currentFocus?.let {
            getSystemService(android.view.inputmethod.InputMethodManager::class.java).hideSoftInputFromWindow(it.windowToken, 0)
        }
        content.removeAllViews()
        content.addView(page(index).view, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        current = index
        tabViews.forEachIndexed { i, t -> t.setTextColor(if (i == index) Ui.ACCENT else Ui.MUTED) }
        if (resumed) page(index).onShow()
    }

    fun showHome() = show(0)
    fun showSettings() = show(2)
    fun showSetup() = show(3)

    override fun onSaveInstanceState(out: Bundle) {
        out.putInt("tab", current)
        super.onSaveInstanceState(out)
    }

    override fun onResume() {
        super.onResume()
        resumed = true
        if (current >= 0) page(current).onShow()
        FreefallAccessibilityService.instance?.overlayController()?.setPillVisible(app.settings.showFloatingButton)
    }

    override fun onPause() {
        if (current >= 0) page(current).onHide()
        resumed = false
        super.onPause()
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (current >= 0) page(current).onShow()
        @Suppress("UNUSED_VARIABLE") val granted = grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED
    }

    @Suppress("unused")
    fun colorOf(v: View): Int = (v.background as? android.graphics.drawable.ColorDrawable)?.color ?: Color.TRANSPARENT

    @Suppress("unused")
    fun spacer(h: Int): View = View(this).also { it.layoutParams = Ui.lp(h = Ui.dp(this, h)) }

    @Suppress("unused")
    fun margin(l: LinearLayout.LayoutParams) = l.margins(this)
}

/** A tab. [view] is built once; [onShow] refreshes it each time it becomes visible. */
abstract class Page(val activity: MainActivity) {
    abstract val title: String
    abstract val view: View
    open fun onShow() {}
    open fun onHide() {}
}
