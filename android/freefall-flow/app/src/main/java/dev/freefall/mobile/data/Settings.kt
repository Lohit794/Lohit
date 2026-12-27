package dev.freefall.mobile.data

import android.content.Context
import android.content.SharedPreferences
import dev.freefall.mobile.BuildConfig
import dev.freefall.mobile.core.Mode
import dev.freefall.mobile.provider.Presets
import dev.freefall.mobile.provider.ModelInfo

/** Plain (non-secret) settings. The API key lives in [SecureStore], never here. */
class Settings(context: Context) {
    private val p: SharedPreferences = context.applicationContext.getSharedPreferences("freefall_settings", Context.MODE_PRIVATE)

    var baseUrl: String
        get() = p.getString("base_url", null) ?: BuildConfig.DEFAULT_BASE_URL.ifBlank { Presets.GOOGLE }
        set(v) = p.edit().putString("base_url", v.trim()).apply()

    var modelId: String
        get() = p.getString("model_id", null) ?: if (baseUrl == Presets.GOOGLE) Presets.NEON else ""
        set(v) = p.edit().putString("model_id", v).apply()

    var mode: Mode
        get() = Mode.parse(p.getString("mode", Mode.DRY_RUN.name))
        set(v) = p.edit().putString("mode", v.name).apply()

    var confirmations: Boolean
        get() = p.getBoolean("confirmations", true)
        set(v) = p.edit().putBoolean("confirmations", v).apply()

    var maxTurnsLive: Int
        get() = p.getInt("max_turns_live", 12).coerceIn(1, 40)
        set(v) = p.edit().putInt("max_turns_live", v.coerceIn(1, 40)).apply()

    var maxRetries: Int
        get() = p.getInt("max_retries", 1).coerceIn(0, 5)
        set(v) = p.edit().putInt("max_retries", v.coerceIn(0, 5)).apply()

    var voiceLanguage: String
        get() = p.getString("voice_lang", "en-IN") ?: "en-IN"
        set(v) = p.edit().putString("voice_lang", v.trim()).apply()

    var preferOnDeviceStt: Boolean
        get() = p.getBoolean("stt_offline", false)
        set(v) = p.edit().putBoolean("stt_offline", v).apply()

    /** "auto" = send screenshots only to models flagged as vision-capable; "on" / "off" force it. */
    var screenshotMode: String
        get() = p.getString("screenshots", "off") ?: "auto"
        set(v) = p.edit().putString("screenshots", v).apply()

    var showFloatingButton: Boolean
        get() = p.getBoolean("floating", false)
        set(v) = p.edit().putBoolean("floating", v).apply()

    var onboardingDone: Boolean
        get() = p.getBoolean("onboarding_done", false)
        set(v) = p.edit().putBoolean("onboarding_done", v).apply()

    var readReplies: Boolean
        get() = p.getBoolean("read_replies", false)
        set(v) = p.edit().putBoolean("read_replies", v).apply()

    // Keep the list out of preferences. Persist only what is needed to start the next task.
    @Volatile var choices: List<ModelInfo> = emptyList()
        private set

    fun setProvider(url: String, model: String) {
        if (baseUrl != url) choices = emptyList()
        val vision = choices.firstOrNull { it.id == model }?.vision
            ?: (url == Presets.GOOGLE && model in Presets.available)
        p.edit().putString("base_url", url).putString("model_id", model)
            .putBoolean("model_vision", vision).apply()
    }

    fun applyModels(models: List<ModelInfo>) {
        choices = models.filter { it.chatCapable }
        setProvider(baseUrl, Presets.select(modelId, choices))
    }

    val modelVision: Boolean get() = p.getBoolean("model_vision", baseUrl == Presets.GOOGLE && modelId in Presets.available)
}
