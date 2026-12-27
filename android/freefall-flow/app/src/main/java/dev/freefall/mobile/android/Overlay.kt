package dev.freefall.mobile.android

import android.accessibilityservice.AccessibilityService
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import dev.freefall.mobile.FreefallApp
import dev.freefall.mobile.agent.AgentListener
import dev.freefall.mobile.agent.AgentState
import dev.freefall.mobile.agent.AgentStatus
import dev.freefall.mobile.agent.Observation
import dev.freefall.mobile.core.Command
import dev.freefall.mobile.ui.Ui
import dev.freefall.mobile.ui.Ui.margins
import dev.freefall.mobile.ui.VoiceActivity
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/**
 * On-screen companion: a draggable pill (state, mic, pause/resume, STOP), a confirmation card and a
 * short-lived target marker. All windows belong to the accessibility service.
 */
class Overlay(private val service: AccessibilityService) : AgentListener {
    private val main = Handler(Looper.getMainLooper())
    private val wm = service.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private val ctx: Context get() = service

    private var pill: LinearLayout? = null
    private var dot: View? = null
    private var label: TextView? = null
    private var pauseBtn: TextView? = null
    private var stopBtn: TextView? = null
    private var pillParams: WindowManager.LayoutParams? = null
    private var card: LinearLayout? = null
    private var marker: View? = null
    private val removeTarget = Runnable { clearTarget() }
    private var attached = false
    private var hiddenForCapture = false
    @Volatile private var pendingConfirm: CountDownLatch? = null

    @Volatile
    private var confirmResult = false

    private fun overlayType() = WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY

    fun attach() {
        main.post {
            if (attached) return@post
            attached = true
            FreefallApp.instance.controller.addListener(this)
        }
    }

    private fun clearTarget() {
        main.removeCallbacks(removeTarget)
        marker?.let { safeRemove(it) }
        marker = null
    }

    private fun dropPill() {
        pill?.let { safeRemove(it) }
        pill = null
        dot = null
        label = null
        pauseBtn = null
        stopBtn = null
        pillParams = null
    }

    fun detach() {
        cancelConfirm()
        main.post {
            FreefallApp.instance.controller.removeListener(this)
            dropPill()
            dismissCard(false)
            clearTarget()
            attached = false
        }
    }

    fun setPillVisible(show: Boolean) {
        main.post {
            if (!attached) return@post
            val s = FreefallApp.instance.controller.status
            if (show || s.state.active) renderStatus(s) else dropPill()
        }
    }

    private fun safeAdd(v: View, lp: WindowManager.LayoutParams): Boolean = try {
        lp.windowAnimations = 0
        wm.addView(v, lp)
        true
    } catch (_: Exception) {
        false
    }

    private fun safeRemove(v: View) {
        try {
            wm.removeView(v)
        } catch (_: Exception) {
        }
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun buildPill() {
        val c = ctx
        val row = LinearLayout(c).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = Ui.rounded(c, 0xEE141B2E.toInt(), 22, 0xFF33406A.toInt())
            setPadding(Ui.dp(c, 12), Ui.dp(c, 6), Ui.dp(c, 6), Ui.dp(c, 6))
        }
        val d = View(c).apply { background = Ui.rounded(c, Ui.GOOD, 6) }
        row.addView(d, Ui.lp(Ui.dp(c, 10), Ui.dp(c, 10)).margins(c, r = 8))
        val l = Ui.text(c, "Flow", 13f, Ui.TEXT, true).apply {
            maxWidth = Ui.dp(c, 104)
            isSingleLine = true
            ellipsize = android.text.TextUtils.TruncateAt.END
        }
        row.addView(l, Ui.lp(w = LinearLayout.LayoutParams.WRAP_CONTENT).margins(c, r = 10))
        val mic = pillButton("\uD83C\uDFA4", Ui.SURFACE2) {
            try {
                service.startActivity(Intent(service, VoiceActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            } catch (_: Exception) {
            }
        }
        row.addView(mic, Ui.lp(Ui.dp(c, 36), Ui.dp(c, 36)).margins(c, r = 4))
        val pb = pillButton("\u23F8", Ui.SURFACE2) {
            val ctl = FreefallApp.instance.controller
            if (ctl.isPaused) ctl.resume() else ctl.pause("Paused with the floating button")
        }
        row.addView(pb, Ui.lp(Ui.dp(c, 36), Ui.dp(c, 36)).margins(c, r = 4))
        val sb = pillButton("\u25A0", Ui.BAD) { FreefallApp.instance.controller.stop("Stopped with the floating button") }
        row.addView(sb, Ui.lp(Ui.dp(c, 36), Ui.dp(c, 36)))
        pill = row
        dot = d
        label = l
        pauseBtn = pb
        stopBtn = sb

        val lp = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.END
            x = Ui.dp(c, 8)
            y = Ui.dp(c, 120)
        }
        pillParams = lp
        var downX = 0f
        var downY = 0f
        var startX = 0
        var startY = 0
        l.setOnTouchListener { _, e ->
            when (e.action) {
                MotionEvent.ACTION_DOWN -> {
                    downX = e.rawX; downY = e.rawY; startX = lp.x; startY = lp.y
                }
                MotionEvent.ACTION_MOVE -> {
                    lp.x = (startX - (e.rawX - downX).toInt()).coerceIn(0, (c.resources.displayMetrics.widthPixels - row.width).coerceAtLeast(0))
                    lp.y = (startY + (e.rawY - downY).toInt()).coerceIn(0, (c.resources.displayMetrics.heightPixels - row.height).coerceAtLeast(0))
                    try {
                        wm.updateViewLayout(row, lp)
                    } catch (_: Exception) {
                    }
                }
            }
            true
        }
        if (!safeAdd(row, lp)) dropPill()
    }

    private fun pillButton(glyph: String, bg: Int, onClick: () -> Unit): TextView =
        TextView(ctx).apply {
            text = glyph
            textSize = 16f
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
            background = Ui.rounded(ctx, bg, 18)
            setOnClickListener { onClick() }
        }

    override fun onStatus(status: AgentStatus) {
        main.post { if (attached) renderStatus(FreefallApp.instance.controller.status) }
    }

    private fun renderStatus(s: AgentStatus) {
        if (!s.state.active) {
            clearTarget()
            dismissCard(false)
            if (!FreefallApp.instance.settings.showFloatingButton) {
                dropPill()
                return
            }
        }
        if (pill == null) buildPill()
        val color = when (s.state) {
            AgentState.IDLE, AgentState.DONE -> Ui.GOOD
            AgentState.THINKING, AgentState.ACTING -> Ui.ACCENT
            AgentState.CONFIRMING, AgentState.PAUSED -> Ui.WARN
            AgentState.STOPPED, AgentState.ERROR -> Ui.BAD
        }
        dot?.background = Ui.rounded(ctx, color, 6)
        label?.text = if (s.state.active) s.state.label else "Flow"
        pill?.getChildAt(2)?.apply {
            contentDescription = "Voice command"
            visibility = if (s.state.active) View.GONE else View.VISIBLE
        }
        pauseBtn?.contentDescription = if (s.state == AgentState.PAUSED) "Resume" else "Pause"
        stopBtn?.contentDescription = "Stop task"
        val active = s.state.active
        stopBtn?.visibility = if (active) View.VISIBLE else View.GONE
        pauseBtn?.visibility = if (active) View.VISIBLE else View.GONE
        pauseBtn?.text = if (s.state == AgentState.PAUSED) "\u25B6" else "\u23F8"
    }

    // ------------------------------------------------------------------------------ capture hiding

    /** Hides every Freefall window so the screenshot shows only the user's app. */
    fun hideForCapture() {
        val latch = CountDownLatch(1)
        main.post {
            hiddenForCapture = true
            listOfNotNull(pill, card, marker).forEach { it.visibility = View.INVISIBLE }
            latch.countDown()
        }
        latch.await(500, TimeUnit.MILLISECONDS)
        Thread.sleep(70)
    }

    fun showAfterCapture() {
        main.post {
            hiddenForCapture = false
            listOfNotNull(pill, card, marker).forEach { it.visibility = View.VISIBLE }
        }
    }

    // ------------------------------------------------------------------------------------ marker

    fun showMarker(cmd: Command, obs: Observation, text: String, dry: Boolean) {
        // Only a small, stationary guide ring. Never attach a display-sized window.
        if (!dry) return
        val pos = when (cmd) {
            is Command.PointEl -> obs.element(cmd.id)?.let { it.centerX to it.centerY }
            is Command.ElType -> obs.element(cmd.id)?.let { it.centerX to it.centerY }
            is Command.ElPress -> obs.element(cmd.id)?.let { it.centerX to it.centerY }
            is Command.PointAt -> obs.toScreenX(cmd.x) to obs.toScreenY(cmd.y)
            is Command.Tap -> obs.toScreenX(cmd.x) to obs.toScreenY(cmd.y)
            is Command.Scroll -> obs.toScreenX(cmd.x) to obs.toScreenY(cmd.y)
            is Command.Swipe -> obs.toScreenX(cmd.x1) to obs.toScreenY(cmd.y1)
            else -> null
        } ?: return
        main.post {
            if (!attached || hiddenForCapture || !FreefallApp.instance.controller.status.state.active) return@post
            clearTarget()
            val size = Ui.dp(ctx, 52)
            val target = object : View(ctx) {
                val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = Ui.WARN
                    style = Paint.Style.STROKE
                    strokeWidth = Ui.dp(ctx, 3).toFloat()
                }
                override fun onDraw(canvas: Canvas) {
                    canvas.drawCircle(width / 2f, height / 2f, width * .41f, paint)
                    canvas.drawCircle(width / 2f, height / 2f, width * .055f, paint)
                }
            }
            target.contentDescription = text
            val lp = WindowManager.LayoutParams(size, size, overlayType(),
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                    WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT).apply {
                gravity = Gravity.TOP or Gravity.LEFT
                x = pos.first - size / 2
                y = pos.second - size / 2
            }
            if (safeAdd(target, lp)) {
                marker = target
                main.postDelayed(removeTarget, 1600)
            }
        }
    }

    // ------------------------------------------------------------------------------- confirmation

    /** Blocks the calling (agent) thread until the user answers. Timeout or cancel = deny. */
    fun confirm(reason: String, description: String, timeoutMs: Long): Boolean {
        val latch = CountDownLatch(1)
        confirmResult = false
        pendingConfirm = latch
        main.post { showCard(reason, description, timeoutMs, latch) }
        val answered = latch.await(timeoutMs + 500, TimeUnit.MILLISECONDS)
        main.post { dismissCard(false) }
        pendingConfirm = null
        return answered && confirmResult
    }

    fun cancelConfirm() {
        confirmResult = false
        pendingConfirm?.countDown()
    }

    private fun showCard(reason: String, description: String, timeoutMs: Long, latch: CountDownLatch) {
        dismissCard(false)
        val c = ctx
        val box = LinearLayout(c).apply {
            orientation = LinearLayout.VERTICAL
            background = Ui.rounded(c, 0xF2141B2E.toInt(), 20, Ui.WARN)
            setPadding(Ui.dp(c, 16), Ui.dp(c, 14), Ui.dp(c, 16), Ui.dp(c, 14))
        }
        box.addView(Ui.text(c, "Freefall wants to ask first", 12f, Ui.WARN, true))
        box.addView(Ui.text(c, description, 16f, Ui.TEXT, true), Ui.lp().margins(c, t = 6))
        box.addView(Ui.text(c, reason, 13f, Ui.MUTED), Ui.lp().margins(c, t = 4))
        val secs = Ui.text(c, "Auto-deny in ${timeoutMs / 1000}s", 12f, Ui.MUTED)
        box.addView(secs, Ui.lp().margins(c, t = 8))
        val row = LinearLayout(c).apply { orientation = LinearLayout.HORIZONTAL }
        row.addView(Ui.button(c, "Deny", Ui.SURFACE2) {
            confirmResult = false
            latch.countDown()
        }, Ui.lp(0, weight = 1f).margins(c, r = 6))
        row.addView(Ui.button(c, "Allow", Ui.WARN, Color.BLACK) {
            confirmResult = true
            latch.countDown()
        }, Ui.lp(0, weight = 1f).margins(c, l = 6))
        box.addView(row, Ui.lp().margins(c, t = 12))
        val lp = WindowManager.LayoutParams(
            (c.resources.displayMetrics.widthPixels * 0.92f).toInt(), WindowManager.LayoutParams.WRAP_CONTENT, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
            y = Ui.dp(c, 48)
        }
        card = box
        if (!attached || pendingConfirm !== latch || !safeAdd(box, lp)) { card = null; latch.countDown(); return }
        val end = System.currentTimeMillis() + timeoutMs
        val tick = object : Runnable {
            override fun run() {
                if (card !== box) return
                val left = ((end - System.currentTimeMillis()) / 1000).coerceAtLeast(0)
                secs.text = "Auto-deny in ${left}s"
                if (left > 0) main.postDelayed(this, 1000)
            }
        }
        main.postDelayed(tick, 500)
    }

    private fun dismissCard(@Suppress("UNUSED_PARAMETER") unused: Boolean) {
        card?.let { safeRemove(it) }
        card = null
    }
}

