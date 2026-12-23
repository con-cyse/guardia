package com.guardia.capabilities

import android.app.AppOpsManager
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.os.Process
import android.provider.Settings
import android.telecom.TelecomManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.Calendar

class GuardiaAndroidCapabilitiesModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("Android context is unavailable")

  override fun definition() = ModuleDefinition {
    Name("GuardiaAndroidCapabilities")

    Function("hasUsageAccess") {
      val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
      appOps.checkOpNoThrow(
        AppOpsManager.OPSTR_GET_USAGE_STATS,
        Process.myUid(),
        context.packageName
      ) == AppOpsManager.MODE_ALLOWED
    }

    Function("openUsageAccessSettings") {
      context.startActivity(
        Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      )
    }

    AsyncFunction("getVisibleApps") {
      val packageManager = context.packageManager
      val launchIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
      val visibleApps = packageManager.queryIntentActivities(launchIntent, PackageManager.MATCH_DEFAULT_ONLY)
      val essentialPackages = getEssentialPackages(packageManager)
      val usageByPackage = getTodayUsageByPackage()

      visibleApps
        .mapNotNull { resolveInfo ->
          val activity = resolveInfo.activityInfo ?: return@mapNotNull null
          val packageName = activity.packageName
          val appInfo = activity.applicationInfo ?: return@mapNotNull null
          val label = resolveInfo.loadLabel(packageManager)?.toString()?.trim().orEmpty()
          if (label.isEmpty()) return@mapNotNull null
          val usage = usageByPackage[packageName]
          val essentialReason = essentialPackages[packageName]
          mapOf(
            "packageName" to packageName,
            "label" to label,
            "isEssential" to (essentialReason != null),
            "essentialReason" to essentialReason,
            "isSystemApp" to ((appInfo.flags and ApplicationInfo.FLAG_SYSTEM) != 0),
            "totalTimeInForegroundMs" to (usage?.totalTimeInForeground ?: 0L),
            "lastTimeUsedMs" to (usage?.lastTimeUsed ?: 0L)
          )
        }
        .distinctBy { it["packageName"] }
        .sortedBy { (it["label"] as String).lowercase() }
    }
  }

  private fun getEssentialPackages(packageManager: PackageManager): Map<String, String> {
    val result = mutableMapOf<String, String>()
    result[context.packageName] = "Guardia"

    packageManager.resolveActivity(
      Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME),
      PackageManager.MATCH_DEFAULT_ONLY
    )?.activityInfo?.packageName?.let { result[it] = "Default launcher" }

    packageManager.resolveActivity(
      Intent(Settings.ACTION_SETTINGS),
      PackageManager.MATCH_DEFAULT_ONLY
    )?.activityInfo?.packageName?.let { result[it] = "Android Settings" }

    val telecom = context.getSystemService(Context.TELECOM_SERVICE) as? TelecomManager
    telecom?.defaultDialerPackage?.let { result[it] = "Default phone app" }
    return result
  }

  private fun getTodayUsageByPackage() = try {
    val manager = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    val start = Calendar.getInstance().apply {
      set(Calendar.HOUR_OF_DAY, 0)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis
    manager.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, start, System.currentTimeMillis())
      ?.associateBy { it.packageName }
      ?: emptyMap()
  } catch (_: SecurityException) {
    emptyMap()
  }
}
