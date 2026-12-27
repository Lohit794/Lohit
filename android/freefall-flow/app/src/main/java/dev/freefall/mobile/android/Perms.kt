package dev.freefall.mobile.android

import android.Manifest
import android.app.Activity
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.Settings

/** Permission state and the deep links to the exact settings screens. */
object Perms {
    fun accessibilityEnabled(ctx: Context): Boolean {
        if (FreefallAccessibilityService.instance != null) return true
        val flat = ComponentName(ctx, FreefallAccessibilityService::class.java).flattenToString()
        val enabled = Settings.Secure.getString(ctx.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES).orEmpty()
        return enabled.split(':').any { it.equals(flat, ignoreCase = true) }
    }


    fun notificationsGranted(ctx: Context): Boolean =
        ctx.getSystemService(NotificationManager::class.java).areNotificationsEnabled()

    fun micGranted(ctx: Context): Boolean =
        ctx.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED

    /** Accessibility is required for acting; notifications and mic are optional. */
    fun requiredMissing(ctx: Context): Boolean = !accessibilityEnabled(ctx)

    fun openAccessibility(ctx: Context) = ctx.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))

    fun openAppInfo(ctx: Context) = ctx.startActivity(
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${ctx.packageName}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    )

    fun requestNotifications(activity: Activity) {
        if (android.os.Build.VERSION.SDK_INT >= 33 && activity.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED &&
            activity.shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS).not() &&
            !notificationsGranted(activity)
        ) {
            // First ask shows the system dialog; if it was denied permanently the dialog never shows, so also offer the settings page.
            activity.requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), REQ_NOTIF)
            return
        }
        if (!notificationsGranted(activity)) {
            activity.startActivity(
                Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, activity.packageName)
            )
        }
    }

    fun requestMic(activity: Activity) {
        activity.requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), REQ_MIC)
    }

    const val REQ_NOTIF = 11
    const val REQ_MIC = 12
}
