package dev.freefall.mobile.android

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.widget.Toast
import java.util.Locale

/** Opt-in spoken feedback. Shut down an idle engine and never read screen text automatically. */
class ReplyVoice(private val ctx: Context) {
    private val main = Handler(Looper.getMainLooper())
    private var engine: TextToSpeech? = null
    private var pending: Pair<String,String>? = null
    private var ready = false
    private var generation = 0
    private val expire = Runnable { stop() }

    fun say(text: String, language: String) {
        pending = text.take(450) to language
        main.removeCallbacks(expire)
        main.postDelayed(expire, 65000)
        if (ready) return play()
        if (engine != null) return
        val id = ++generation
        try {
            engine = TextToSpeech(ctx) { status ->
                main.post {
                    if (id != generation) return@post
                    if (status != TextToSpeech.SUCCESS) unavailable() else {
                        ready = true
                        play()
                    }
                }
            }
        } catch (_: Exception) { unavailable() }
    }

    private fun play() {
        val (text, tag) = pending ?: return
        val tts = engine ?: return
        val language = if (text.any { it in 'ఀ'..'౿' }) "te-IN" else tag
        val ok = runCatching {
            tts.setLanguage(Locale.forLanguageTag(language)) >= TextToSpeech.LANG_AVAILABLE &&
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "flow") == TextToSpeech.SUCCESS
        }.getOrDefault(false)
        if (!ok) unavailable()
        pending = null
    }

    private fun unavailable() {
        Toast.makeText(ctx, "Install a voice for this language in Android text-to-speech settings.", Toast.LENGTH_LONG).show()
        stop()
    }

    fun stop() {
        main.removeCallbacks(expire)
        generation++
        pending = null
        ready = false
        runCatching { engine?.stop(); engine?.shutdown() }
        engine = null
    }
}
