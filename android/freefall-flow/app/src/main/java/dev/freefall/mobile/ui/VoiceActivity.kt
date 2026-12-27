package dev.freefall.mobile.ui

import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.text.InputFilter
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import dev.freefall.mobile.FreefallApp
import dev.freefall.mobile.agent.StartResult
import dev.freefall.mobile.android.Perms
import dev.freefall.mobile.ui.Ui.margins

/** One user-initiated utterance. An editable transcript must be accepted before any task starts. */
class VoiceActivity : Activity() {
    private val app get() = FreefallApp.instance
    private val telugu get() = app.settings.voiceLanguage == "te-IN"
    private fun tr(en: String, te: String) = if (telugu) te else en
    private var mic: SpeechRecognizer? = null
    private val handler = Handler(Looper.getMainLooper())
    private lateinit var heading: TextView
    private lateinit var transcript: EditText
    private lateinit var retry: TextView
    private lateinit var run: TextView
    private lateinit var hint: TextView
    private var standard = false
    private val timeout = Runnable { fail(tr("Listening timed out. Try again or type.", "సమయం ముగిసింది. మళ్లీ చెప్పండి లేదా టైప్ చేయండి.")) }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        app.quiet()
        window.setGravity(Gravity.BOTTOM)
        window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE or WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_HIDDEN)
        val box = Ui.card(this)
        heading = Ui.text(this, "", 15f, Ui.ACCENT, true)
        transcript = EditText(this).apply {
            hint = tr("Speak or type a command", "చెప్పండి లేదా టైప్ చేయండి")
            setTextColor(Ui.TEXT)
            setHintTextColor(Ui.MUTED)
            background = Ui.rounded(this@VoiceActivity, Ui.SURFACE2, 12)
            setPadding(20, 16, 20, 16)
            maxLines = 4
            filters = arrayOf(InputFilter.LengthFilter(1500))
            setText(state?.getString("text").orEmpty())
        }
        hint = Ui.text(this, "", 13f, Ui.MUTED)
        box.addView(heading)
        box.addView(transcript, Ui.lp().margins(this, t=10, b=10))
        box.addView(hint)
        val row = LinearLayout(this)
        retry = Ui.outlineButton(this, tr("Try again","మళ్లీ చెప్పండి")) { requestVoice() }
        run = Ui.button(this, tr("Run", "అమలు చేయి")) { submit() }
        row.addView(retry, Ui.lp(0, weight=1f).margins(this, r=4))
        row.addView(run, Ui.lp(0, weight=1f).margins(this, l=4))
        box.addView(row, Ui.lp().margins(this, t=12, b=8))
        box.addView(Ui.outlineButton(this, tr("Cancel","రద్దు")) { release(); finish() })
        setContentView(ScrollView(this).apply { addView(box) })
        window.setLayout(WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.WRAP_CONTENT)
        if (state == null) requestVoice() else review()
    }

    override fun onSaveInstanceState(out: Bundle) {
        out.putString("text", transcript.text.toString())
        super.onSaveInstanceState(out)
    }

    private fun requestVoice() {
        if (!Perms.micGranted(this)) {
            requestPermissions(arrayOf(android.Manifest.permission.RECORD_AUDIO), Perms.REQ_MIC)
        } else listen()
    }

    override fun onRequestPermissionsResult(code: Int, permissions: Array<out String>, results: IntArray) {
        super.onRequestPermissionsResult(code, permissions, results)
        if (code == Perms.REQ_MIC && results.firstOrNull() == PackageManager.PERMISSION_GRANTED) listen()
        else fail(tr("Microphone permission is off. You can type below.", "మైక్ అనుమతి లేదు. ఇక్కడ టైప్ చేయండి."))
    }

    private fun listen() {
        release()
        val local = !standard && app.settings.preferOnDeviceStt && Build.VERSION.SDK_INT >= 31 &&
            runCatching { SpeechRecognizer.isOnDeviceRecognitionAvailable(this) }.getOrDefault(false)
        if (!local && !SpeechRecognizer.isRecognitionAvailable(this)) {
            fail(tr("No speech service. Type or enable speech recognition on your phone.", "వాయిస్ సేవ లేదు. ఇక్కడ టైప్ చేయండి లేదా ఫోన్‌లో వాయిస్ సేవను ప్రారంభించండి."))
            return
        }
        heading.text = tr("Starting microphone…", "మైక్ ప్రారంభమవుతోంది…")
        hint.text = if (local) tr("On this device", "ఈ ఫోన్‌లోనే") else tr("The phone’s speech service may use the internet.", "వాయిస్ సేవ ఇంటర్నెట్ వాడొచ్చు.")
        retry.visibility = View.GONE
        run.visibility = View.GONE
        transcript.isEnabled = false
        transcript.setText("")
        handler.postDelayed(timeout, 16000)
        try {
            val sr = if (local && Build.VERSION.SDK_INT >= 31) SpeechRecognizer.createOnDeviceSpeechRecognizer(this)
                else SpeechRecognizer.createSpeechRecognizer(this)
            mic = sr
            sr.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {
                    if (mic === sr) heading.text = tr("Listening · English", "వింటున్నాను · తెలుగు")
                }
                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() { if (mic === sr) heading.text = tr("Processing…", "వేచి ఉండండి…") }
                override fun onEvent(eventType: Int, params: Bundle?) {}
                private fun words(bundle: Bundle?) = bundle?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty().trim()
                override fun onResults(results: Bundle?) {
                    if (mic !== sr) return
                    val text = words(results)
                    if (text.isEmpty() || text.length > 1500) { onError(SpeechRecognizer.ERROR_NO_MATCH); return }
                    transcript.setText(text)
                    review()
                }
                override fun onPartialResults(partialResults: Bundle?) {
                    if (mic === sr) transcript.setText(words(partialResults))
                }
                override fun onError(error: Int) {
                    if (mic !== sr) return
                    if (local) { offerService(); return }
                    fail(when (error) {
                        SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED, SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE ->
                            tr("Install English speech recognition or type below.", "తెలుగు వాయిస్ ప్యాక్ ఇన్‌స్టాల్ చేయండి లేదా ఇక్కడ టైప్ చేయండి.")
                        SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT ->
                            tr("Speech service is offline. Try typing.", "వాయిస్ సేవకు ఇంటర్నెట్ కావాలి. టైప్ చేయండి.")
                        else -> tr("Couldn’t hear that. Try again or type.", "సరిగా వినిపించలేదు. మళ్లీ చెప్పండి లేదా టైప్ చేయండి.")
                    })
                }
            })
            sr.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, local)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, app.settings.voiceLanguage)
                putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, packageName)
            })
        } catch (_: Exception) {
            if (local) offerService() else fail(tr("Voice is unavailable. Type below.", "వాయిస్ అందుబాటులో లేదు. ఇక్కడ టైప్ చేయండి."))
        }
    }
    private fun offerService() {
        standard = true
        fail(tr("Local speech unavailable. Retry with your phone’s speech service, which may go online.",
            "ఆఫ్‌లైన్ వాయిస్ అందుబాటులో లేదు. మళ్లీ ప్రయత్నిస్తే ఇంటర్నెట్ వాడొచ్చు."))
    }
    private fun release() {
        handler.removeCallbacks(timeout)
        val old = mic
        mic = null
        runCatching { old?.cancel() }
        runCatching { old?.destroy() }
    }
    private fun review() {
        release()
        transcript.isEnabled = true
        transcript.setSelection(transcript.length())
        retry.visibility = View.VISIBLE
        run.visibility = View.VISIBLE
        heading.text = tr("Check your command", "మీ ఆదేశాన్ని చూసుకోండి") + " · " + app.settings.mode.label
        hint.text = tr("AI tasks send screen text and your command to your provider.", "AI పనుల కోసం మీ ఆదేశం, స్క్రీన్‌పై ఉన్న టెక్స్ట్ మీ ప్రొవైడర్‌కు వెళ్తాయి.")
    }
    private fun fail(message: String) {
        review()
        heading.text = message + " · " + app.settings.mode.label
    }
    private fun submit() {
        val text = transcript.text.toString().trim()
        if (text.isEmpty()) { heading.text = tr("Type a command", "ఆదేశం టైప్ చేయండి"); return }
        when (val result = app.submitTask(text, "voice")) {
            is StartResult.Refused -> heading.text = result.reason
            StartResult.Started -> { run.isEnabled = false; finish() }
        }
    }
    override fun onStop() {
        if (mic != null) review()
        super.onStop()
    }
    override fun onDestroy() { release(); super.onDestroy() }
}
