package dev.freefall.mobile.provider

import java.net.URI

object Presets {
    const val GOOGLE = "https://generativelanguage.googleapis.com/v1beta/openai"
    const val NEON = "gemini-4-neon"
    const val CARBON = "gemini-4-carbon"
    const val HELIUM = "gemini-helium"
    val available = linkedMapOf(NEON to "Neon", CARBON to "Carbon", HELIUM to "Helium")
    fun endpoint(text: String): String? {
        val base = OpenAiCompatibleProvider.normalizeBaseUrl(text)
        val uri = runCatching { URI(base) }.getOrNull() ?: return null
        if (uri.scheme != "https" || uri.host.isNullOrBlank() || uri.rawUserInfo != null ||
            uri.rawFragment != null || uri.rawQuery != null || uri.port > 65535 || uri.port == 0) return null
        return base
    }

    fun select(current: String, models: List<ModelInfo>): String {
        // A model listing is not proof of access. Never silently change the pinned model.
        if (current.isNotBlank()) return current
        val chat = models.filter { it.chatCapable }
        return available.keys.firstOrNull { id -> chat.any { it.id == id } }
            ?: ModelCatalog.pickLatest(chat)?.id.orEmpty()
    }
}
