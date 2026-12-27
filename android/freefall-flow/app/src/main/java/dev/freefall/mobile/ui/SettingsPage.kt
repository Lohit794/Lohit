package dev.freefall.mobile.ui

import android.graphics.Color
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Switch
import android.widget.TextView
import dev.freefall.mobile.core.Redact
import dev.freefall.mobile.provider.CancelToken
import dev.freefall.mobile.provider.ModelCatalog
import dev.freefall.mobile.provider.Presets
import dev.freefall.mobile.provider.ChatMessage
import dev.freefall.mobile.provider.StreamListener
import android.widget.Toast
import dev.freefall.mobile.provider.ModelInfo
import dev.freefall.mobile.provider.ProviderException
import dev.freefall.mobile.provider.VisionSource
import dev.freefall.mobile.ui.Ui.margins
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class SettingsPage(activity: MainActivity) : Page(activity) {
    override val title = "Settings"
    private val ctx = activity
    private val app get() = activity.app
    private val s get() = app.settings

    private val baseUrl = inputField("https://your-provider.example/v1", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI)
    private val apiKey = inputField("Paste API key", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD)
    private val keyStatus = Ui.text(ctx, "", 12f, Ui.MUTED)
    private val fetchStatus = Ui.text(ctx, "", 13f, Ui.MUTED)
    private val filter = inputField("Filter models", InputType.TYPE_CLASS_TEXT)
    private val modelList = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL }
    private val modelSummary = Ui.text(ctx, "", 12f, Ui.MUTED)
    private val model = inputField("Model ID", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS)
    private val verify = Ui.button(ctx, "Save & test") { saveAndFetch(false) }
    private val discover = Ui.outlineButton(ctx, "List models") { saveAndFetch(true) }
    private val readAloud = Switch(ctx)
    private var visible = false
    private var filterJob = Runnable { renderModels() }
    private val handler = android.os.Handler(android.os.Looper.getMainLooper())
    private var initialized = false
    private var binding = false
    private val confirmations = Switch(ctx)
    private val floating = Switch(ctx)
    private val offline = Switch(ctx)
    private val language = Ui.text(ctx, "", 14f, Ui.TEXT, true)
    private val shotButtons = LinkedHashMap<String, TextView>()
    private val turnsText = Ui.text(ctx, "", 15f, Ui.TEXT, true)
    private val retriesText = Ui.text(ctx, "", 15f, Ui.TEXT, true)
    private var fetching = false
    private var filterText = ""

    private fun inputField(hintText: String, type: Int) = EditText(ctx).apply {
        hint = hintText
        setHintTextColor(Ui.MUTED)
        setTextColor(Ui.TEXT)
        textSize = 15f
        inputType = type
        isSingleLine = true
        background = Ui.rounded(ctx, Ui.SURFACE2, 12)
        setPadding(Ui.dp(ctx, 12), Ui.dp(ctx, 11), Ui.dp(ctx, 12), Ui.dp(ctx, 11))
    }

    override val view: View = ScrollView(ctx).apply {
        addView(LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(Ui.dp(ctx, 16), Ui.dp(ctx, 16), Ui.dp(ctx, 16), Ui.dp(ctx, 32))
            build(this)
        })
    }

    private fun section(root: LinearLayout, name: String): LinearLayout {
        root.addView(Ui.text(ctx, name, 13f, Ui.ACCENT, true), Ui.lp().margins(ctx, t = 18, b = 8))
        val c = Ui.card(ctx)
        root.addView(c, Ui.lp())
        return c
    }

    private fun switchRow(parent: LinearLayout, label: String, sub: String, sw: Switch, onChange: (Boolean) -> Unit) {
        val row = LinearLayout(ctx).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        val col = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL }
        col.addView(Ui.text(ctx, label, 15f, Ui.TEXT, true))
        col.addView(Ui.text(ctx, sub, 12f, Ui.MUTED), Ui.lp().margins(ctx, t = 2))
        row.addView(col, Ui.lp(0, weight = 1f))
        row.addView(sw)
        sw.contentDescription = label
        sw.setOnCheckedChangeListener { _, v -> if (!binding) onChange(v) }
        parent.addView(row, Ui.lp().margins(ctx, t = 8, b = 8))
    }

    private fun stepper(parent: LinearLayout, label: String, value: TextView, minus: () -> Unit, plus: () -> Unit) {
        val row = LinearLayout(ctx).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        row.addView(Ui.text(ctx, label, 15f, Ui.TEXT, true), Ui.lp(0, weight = 1f))
        row.addView(Ui.outlineButton(ctx, "\u2212") { minus() }, Ui.lp(Ui.dp(ctx, 44)))
        value.gravity = Gravity.CENTER
        row.addView(value, Ui.lp(Ui.dp(ctx, 44)))
        row.addView(Ui.outlineButton(ctx, "+") { plus() }, Ui.lp(Ui.dp(ctx, 44)))
        parent.addView(row, Ui.lp().margins(ctx, t = 8, b = 8))
    }

    private fun build(root: LinearLayout) {
        root.addView(Ui.text(ctx, "Settings", 28f, Ui.TEXT, true))

        val prov = section(root, "AI MODEL")
        prov.addView(Ui.text(ctx, "Gemini presets", 16f, Ui.TEXT, true))
        prov.addView(Ui.text(ctx, "Neon balances speed and reasoning. Carbon is for complex tasks. Helium favours speed. Neon requires billing. Helium has a limited free tier for eligible accounts. Check your API plan.", 13f, Ui.MUTED), Ui.lp().margins(ctx, t = 5, b = 10))
        val options = LinearLayout(ctx).apply { orientation = LinearLayout.HORIZONTAL }
        for ((id, title) in Presets.available) {
            val b = Ui.outlineButton(ctx, title) {
                if (fetching) return@outlineButton
                if (Presets.endpoint(baseUrl.text.toString()) != Presets.GOOGLE) apiKey.setText("")
                baseUrl.setText(Presets.GOOGLE)
                model.setText(id)
                fetchStatus.setTextColor(Ui.MUTED)
                fetchStatus.text = "Tap Save & test to use $title."
            }
            b.setPadding(0, Ui.dp(ctx, 12), 0, Ui.dp(ctx, 12))
            options.addView(b, Ui.lp(0, weight = 1f).margins(ctx, r = 4))
        }
        prov.addView(options, Ui.lp().margins(ctx, b = 12))
        prov.addView(Ui.text(ctx, "Model ID", 12f, Ui.MUTED))
        prov.addView(model, Ui.lp().margins(ctx, t = 4, b = 10))
        prov.addView(Ui.text(ctx, "Provider URL · HTTPS, OpenAI-compatible", 12f, Ui.MUTED))
        prov.addView(baseUrl, Ui.lp().margins(ctx, t = 4, b = 10))
        prov.addView(Ui.text(ctx, "Your API key", 12f, Ui.MUTED))
        apiKey.isSaveEnabled = false
        apiKey.importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO
        prov.addView(apiKey, Ui.lp().margins(ctx, t = 4))
        prov.addView(keyStatus, Ui.lp().margins(ctx, t = 4, b = 10))
        val row = LinearLayout(ctx).apply { orientation = LinearLayout.HORIZONTAL }
        row.addView(verify, Ui.lp(0, weight = 1f).margins(ctx, r = 4))
        row.addView(discover, Ui.lp(0, weight = 1f).margins(ctx, l = 4))
        prov.addView(row)
        prov.addView(fetchStatus, Ui.lp().margins(ctx, t = 8))
        prov.addView(Ui.text(ctx, "Save & test sends a short test message, without screen data. List models also saves these settings. Keys are encrypted on this phone and tied to the saved URL.", 12f, Ui.MUTED), Ui.lp().margins(ctx, t = 6, b = 10))
        prov.addView(Ui.outlineButton(ctx, "Clear saved key") {
            if (!fetching && !app.controller.isRunning) {
                app.secure.clearApiKey()
                Redact.clearRegistered()
                apiKey.setText("")
                refreshKeyStatus()
                fetchStatus.text = "Key cleared"
                fetchStatus.setTextColor(Ui.MUTED)
            } else Toast.makeText(ctx, "Stop the active task or wait for the check to finish.", Toast.LENGTH_SHORT).show()
        })
        val models = section(root, "AVAILABLE MODELS")
        models.addView(modelSummary, Ui.lp().margins(ctx, t = 6, b = 8))
        filter.addTextChangedListener(object : android.text.TextWatcher {
            override fun beforeTextChanged(a: CharSequence?, b: Int, c: Int, d: Int) {}
            override fun onTextChanged(a: CharSequence?, b: Int, c: Int, d: Int) {}
            override fun afterTextChanged(e: android.text.Editable?) {
                filterText = e?.toString().orEmpty()
                handler.removeCallbacks(filterJob)
                handler.postDelayed(filterJob, 180)
            }
        })
        models.addView(filter, Ui.lp().margins(ctx, b = 8))
        models.addView(modelList, Ui.lp())

        val shots = section(root, "SCREENSHOTS TO THE MODEL")
        val shotRow = LinearLayout(ctx).apply { orientation = LinearLayout.HORIZONTAL }
        for ((key, name) in listOf("auto" to "Auto (vision models)", "on" to "Always", "off" to "Never")) {
            val b = Ui.text(ctx, name, 12f, Ui.MUTED, true).apply {
                gravity = Gravity.CENTER
                setPadding(Ui.dp(ctx, 4), Ui.dp(ctx, 11), Ui.dp(ctx, 4), Ui.dp(ctx, 11))
                setOnClickListener { s.screenshotMode = key; renderShots() }
            }
            shotButtons[key] = b
            shotRow.addView(b, Ui.lp(0, weight = 1f).margins(ctx, l = 3, r = 3))
        }
        shots.addView(shotRow)
        shots.addView(
            Ui.text(ctx, "Screenshots leave the phone only to your provider, only while a task runs. 'Never' sends just the accessibility element list.", 12f, Ui.MUTED),
            Ui.lp().margins(ctx, t = 8)
        )

        val agent = section(root, "AGENT")
        switchRow(agent, "Ask before risky actions", "Send, delete, pay, passwords. Destructive system actions always ask.", confirmations) { s.confirmations = it }
        stepper(agent, "Max steps per task", turnsText, { s.maxTurnsLive -= 1; renderSteppers() }, { s.maxTurnsLive += 1; renderSteppers() })
        stepper(agent, "Retries on failure", retriesText, { s.maxRetries -= 1; renderSteppers() }, { s.maxRetries += 1; renderSteppers() })

        val voice = section(root, "VOICE")
        voice.addView(language, Ui.lp().margins(ctx, b = 8))
        val langs = LinearLayout(ctx).apply { orientation = LinearLayout.HORIZONTAL }
        for ((tag, name) in listOf("te-IN" to "తెలుగు", "en-IN" to "English")) {
            langs.addView(Ui.outlineButton(ctx, name) {
                s.voiceLanguage = tag
                renderLanguage()
            }, Ui.lp(0, weight = 1f).margins(ctx, r = 5))
        }
        voice.addView(langs)
        switchRow(voice, "Speak replies", "Read assistant replies aloud with Android text-to-speech. Your voice engine may go online.", readAloud) {
            s.readReplies = it
            if (it) app.speakReply(if (s.voiceLanguage == "te-IN") "నమస్కారం. మీకు ఎలా సహాయం చేయాలి?" else "Voice feedback is on.")
            else app.quiet()
        }
        switchRow(voice, "Prefer on-device recognition", "Uses a local pack when supported. The standard speech service may use the internet.", offline) { s.preferOnDeviceStt = it }

        val disp = section(root, "DISPLAY")
        switchRow(disp, "Floating mic between tasks", "Use voice over other apps. Drag the label to move it. Stop always appears during a task.", floating) {
            s.showFloatingButton = it
            dev.freefall.mobile.android.FreefallAccessibilityService.instance?.overlayController()?.setPillVisible(it)
        }

        root.addView(Ui.outlineButton(ctx, "Permissions & setup") { activity.showSetup() }, Ui.lp().margins(ctx, t = 18))
        root.addView(
            Ui.text(ctx, "Freefall for Android \u00B7 MIT \u00B7 port of github.com/walidboulanouar/freefall", 11f, Ui.MUTED).apply { gravity = Gravity.CENTER },
            Ui.lp().margins(ctx, t = 14)
        )
    }

    private fun renderLanguage() {
        language.text = if (s.voiceLanguage == "te-IN") "తెలుగు · Telugu" else "English · India"
    }

    override fun onShow() {
        visible = true
        if (!initialized) {
            baseUrl.setText(s.baseUrl)
            model.setText(s.modelId)
            initialized = true
        }
        renderLanguage()
        binding = true
        confirmations.isChecked = s.confirmations
        readAloud.isChecked = s.readReplies
        floating.isChecked = s.showFloatingButton
        offline.isChecked = s.preferOnDeviceStt
        binding = false
        refreshKeyStatus()
        renderShots()
        renderSteppers()
        renderModels()
    }

    override fun onHide() {
        visible = false
        handler.removeCallbacks(filterJob)
        apiKey.setText("")
    }

    private fun refreshKeyStatus() {
        val has = app.secure.hasKey(s.baseUrl)
        keyStatus.text = if (has) "\u2713 Key saved for ${s.baseUrl}" else "No key saved yet."
        keyStatus.setTextColor(if (has) Ui.GOOD else Ui.MUTED)
    }

    private fun renderShots() {
        for ((k, b) in shotButtons) {
            val sel = s.screenshotMode == k
            b.setTextColor(if (sel) Ui.BG else Ui.MUTED)
            b.background = Ui.rounded(ctx, if (sel) Ui.ACCENT else Ui.SURFACE2, 10)
        }
    }

    private fun renderSteppers() {
        turnsText.text = s.maxTurnsLive.toString()
        retriesText.text = s.maxRetries.toString()
    }

    private fun saveAndFetch(list: Boolean) {
        if (fetching) return
        val url = Presets.endpoint(baseUrl.text.toString())
        val id = model.text.toString().trim()
        val typed = apiKey.text.toString().trim()
        fetchStatus.setTextColor(Ui.WARN)
        if (app.controller.isRunning) { fetchStatus.text = "Finish the current task first."; return }
        if (url == null) { fetchStatus.text = "Enter a trusted HTTPS URL without a query or key."; return }
        if (!list && id.isEmpty()) { fetchStatus.text = "Choose a preset or enter a model ID."; return }
        if (typed.isBlank() && !app.secure.hasKey(url)) {
            fetchStatus.text = "Enter an API key for this URL. A saved key cannot be used at a different address."
            return
        }
        apiKey.setText("")
        fetching = true
        listOf(verify, discover, apiKey, baseUrl, model).forEach { it.isEnabled = false }
        fetchStatus.setTextColor(Ui.MUTED)
        fetchStatus.text = if (list) "Getting model list…" else "Testing $id…"
        val appContext = app
        Thread {
            var ok = false
            val result = try {
                if (typed.isNotEmpty()) {
                    appContext.secure.save(url, typed)
                    Redact.register(typed)
                }
                s.setProvider(url, id)
                val provider = appContext.buildProvider()
                if (list) {
                    val rows = provider.listModels(CancelToken())
                    s.applyModels(ModelCatalog.sortedLatestFirst(rows))
                    ok = s.choices.isNotEmpty()
                    if (!ok) "No chat models listed. Try Save & test with a model ID."
                    else "Saved. Tap a model below to select it."
                } else {
                    val answer = provider.streamChat(id, listOf(ChatMessage("user", "Reply only with OK")), 24,
                        object : StreamListener { override fun onDelta(text: String) {} }, CancelToken())
                    ok = answer.isNotBlank()
                    if (ok) "Connected to $id" else "Saved. The test returned no text. Try another model."
                }
            } catch (e: ProviderException) {
                "Saved. " + e.userMessage()
            } catch (_: Exception) {
                "Could not complete the check. Verify your key and connection."
            }
            activity.runOnUiThread {
                if (activity.isDestroyed) return@runOnUiThread
                fetching = false
                listOf(verify, discover, apiKey, baseUrl, model).forEach { it.isEnabled = true }
                model.setText(s.modelId)
                baseUrl.setText(s.baseUrl)
                refreshKeyStatus()
                fetchStatus.setTextColor(if (ok) Ui.GOOD else Ui.BAD)
                fetchStatus.text = result
                if (visible) renderModels()
            }
        }.start()
    }

    private fun renderModels() {
        modelList.removeAllViews()
        val all = s.choices
        val latest = all.firstOrNull()
        val vision = all.count { it.vision }
        modelSummary.text = if (all.isEmpty()) "Use List models to browse. A manually selected model stays active across restarts." else
            "${all.size} chat models \u00B7 $vision can see images \u00B7 selected: ${s.modelId.ifBlank { "none" }}"
        val q = filterText.trim().lowercase()
        val sorted = all.filter { q.isEmpty() || it.id.lowercase().contains(q) }
        val fmt = SimpleDateFormat("MMM yyyy", Locale.getDefault())
        for (m in sorted.take(8)) {
            val selected = m.id == s.modelId
            val row = LinearLayout(ctx).apply {
                orientation = LinearLayout.VERTICAL
                background = Ui.rounded(ctx, if (selected) 0xFF22325F.toInt() else Ui.SURFACE2, 12, if (selected) Ui.ACCENT else null)
                setPadding(Ui.dp(ctx, 12), Ui.dp(ctx, 10), Ui.dp(ctx, 12), Ui.dp(ctx, 10))
                setOnClickListener {
                    if (fetching || app.controller.isRunning || Presets.endpoint(baseUrl.text.toString()) != s.baseUrl) {
                        Toast.makeText(ctx, "Finish the task and refresh this provider first.", Toast.LENGTH_SHORT).show()
                        return@setOnClickListener
                    }
                    s.setProvider(s.baseUrl, m.id)
                    model.setText(m.id)
                    fetchStatus.setTextColor(Ui.MUTED)
                    fetchStatus.text = "Selected ${m.id}. Tap Save & test to check access."
                    renderModels()
                }
            }
            row.addView(Ui.text(ctx, (if (selected) "\u25CF " else "\u25CB ") + m.id, 14f, Ui.TEXT, true))
            val chips = LinearLayout(ctx).apply { orientation = LinearLayout.HORIZONTAL }
            if (m.id == latest?.id) chips.addView(Ui.chip(ctx, "LATEST", Ui.GOOD, Color.BLACK), Ui.lp().margins(ctx, r = 6))
            when {
                m.vision && m.visionSource == VisionSource.METADATA -> chips.addView(Ui.chip(ctx, "VISION", Ui.ACCENT), Ui.lp().margins(ctx, r = 6))
                m.vision -> chips.addView(Ui.chip(ctx, "VISION?", 0xFF6B5BB0.toInt()), Ui.lp().margins(ctx, r = 6))
                else -> chips.addView(Ui.chip(ctx, "TEXT ONLY", 0xFF444C66.toInt()), Ui.lp().margins(ctx, r = 6))
            }
            m.created?.let { chips.addView(Ui.text(ctx, fmt.format(Date(it * 1000)), 11f, Ui.MUTED)) }
            row.addView(chips, Ui.lp().margins(ctx, t = 6))
            modelList.addView(row, Ui.lp().margins(ctx, b = 8))
        }
        if (sorted.size > 8) modelList.addView(Ui.text(ctx, "Showing 8 of ${sorted.size}. Use the filter to narrow down.", 12f, Ui.MUTED))
    }
}
