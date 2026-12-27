package dev.freefall.mobile.quick

import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.provider.Settings
import java.util.concurrent.Executors

/** Shared by the microphone, typed commands and quick launcher. Worker use only. */
object LaunchIndex {
    @JvmField val worker = Executors.newSingleThreadExecutor()
    private var labels = emptyMap<String, Set<String>>()
    private var built = -60_000L

    class Ambiguous : Exception()

    @JvmStatic @Synchronized @Throws(Ambiguous::class)
    fun resolve(context: Context, name: String): Intent? {
        val key = AppNames.labelKey(name)
        if (key.isBlank()) return null
        if (key == "settings") return Intent(Settings.ACTION_SETTINGS)
        val pm = context.packageManager
        val now = SystemClock.elapsedRealtime()
        if (now - built >= 60_000L || key !in labels) {
            val index = HashMap<String, MutableSet<String>>()
            val probe = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
            for (r in pm.queryIntentActivities(probe, 0)) {
                val info = r.activityInfo ?: continue
                if (!info.exported || context.packageName == info.packageName) continue
                val label = runCatching { r.loadLabel(pm)?.toString() }.getOrNull() ?: continue
                index.getOrPut(AppNames.labelKey(label)) { linkedSetOf() }.add(info.packageName)
                index.getOrPut(info.packageName.lowercase()) { linkedSetOf() }.add(info.packageName)
            }
            built = now
            labels = index
        }
        val choices = labels[key] ?: return null
        if (choices.size != 1) throw Ambiguous()
        return pm.getLaunchIntentForPackage(choices.first())
    }
}
