package com.guardia.capabilities

import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.os.Process
import android.os.SystemClock
import android.provider.Settings
import android.telecom.TelecomManager
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.Mac
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec
import java.security.SecureRandom
import android.util.Base64
import java.util.Calendar

class GuardiaAndroidCapabilitiesModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("Android context is unavailable")

  override fun definition() = ModuleDefinition {
    Name("GuardiaAndroidCapabilities")

    Function("hasUsageAccess") { hasUsageAccess() }

    Function("openUsageAccessSettings") {
      context.startActivity(
        Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      )
    }

    Function("hasGuardianPin") { hasGuardianPin() }
    AsyncFunction("setGuardianPin") { currentPin: String?, pin: String -> setGuardianPin(currentPin, pin) }
    AsyncFunction("verifyGuardianPin") { pin: String -> verifyGuardianPin(pin) }

    AsyncFunction("getVisibleApps") {
      val packageManager = context.packageManager
      val launchIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
      val visibleApps = packageManager.queryIntentActivities(launchIntent, 0)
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

    AsyncFunction("getContinuityReport") { packageName: String ->
      getContinuityReport(packageName)
    }
  }

  private fun hasGuardianPin(): Boolean =
    context.getSharedPreferences("guardia_guardian", Context.MODE_PRIVATE).contains("pin")

  @Synchronized
  private fun setGuardianPin(currentPin: String?, pin: String) {
    require(pin.matches(Regex("[0-9]{6,12}"))) { "PIN must contain 6 to 12 digits." }
    val preferences = context.getSharedPreferences("guardia_guardian", Context.MODE_PRIVATE)
    if (preferences.contains("pin") && (currentPin == null || !verifyGuardianPin(currentPin))) {
      throw IllegalStateException("Current guardian PIN is invalid or temporarily locked.")
    }
    if (!preferences.contains("pin")) deleteGuardianKey()
    val salt = ByteArray(16).also(SecureRandom()::nextBytes)
    val verifier = derivePin(pin, salt)
    val plaintext = Base64.encodeToString(salt, Base64.NO_WRAP) + ":" + Base64.encodeToString(verifier, Base64.NO_WRAP)
    val cipher = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, guardianKey()) }
    val encrypted = cipher.doFinal(plaintext.toByteArray(Charsets.UTF_8))
    val record = Base64.encodeToString(cipher.iv, Base64.NO_WRAP) + ":" + Base64.encodeToString(encrypted, Base64.NO_WRAP)
    check(context.getSharedPreferences("guardia_guardian", Context.MODE_PRIVATE).edit()
      .putString("pin", record).putInt("failedAttempts", 0).putLong("lockedUntil", 0L).commit()) {
      "Could not securely save the guardian PIN."
    }
  }

  @Synchronized
  private fun verifyGuardianPin(pin: String): Boolean {
    val preferences = context.getSharedPreferences("guardia_guardian", Context.MODE_PRIVATE)
    val now = System.currentTimeMillis()
    if (preferences.getLong("lockedUntil", 0L) > now) return false
    val record = decryptGuardianRecord() ?: return false
    val parts = record.split(':')
    if (parts.size != 2) return false
    val salt = Base64.decode(parts[0], Base64.NO_WRAP)
    val expected = Base64.decode(parts[1], Base64.NO_WRAP)
    val valid = pin.matches(Regex("[0-9]{6,12}")) && java.security.MessageDigest.isEqual(expected, derivePin(pin, salt))
    val failures = if (valid) 0 else preferences.getInt("failedAttempts", 0) + 1
    check(preferences.edit().putInt("failedAttempts", failures)
      .putLong("lockedUntil", if (failures >= 5) now + 30_000L else 0L).commit()) {
      "Could not persist guardian PIN attempt status."
    }
    return valid
  }

  private fun decryptGuardianRecord(): String? {
    val record = context.getSharedPreferences("guardia_guardian", Context.MODE_PRIVATE).getString("pin", null) ?: return null
    val parts = record.split(':')
    if (parts.size != 2) return null
    val cipher = Cipher.getInstance("AES/GCM/NoPadding")
    cipher.init(Cipher.DECRYPT_MODE, guardianKey(), GCMParameterSpec(128, Base64.decode(parts[0], Base64.NO_WRAP)))
    return String(cipher.doFinal(Base64.decode(parts[1], Base64.NO_WRAP)), Charsets.UTF_8)
  }

  private fun guardianKey(): SecretKey {
    val keyStore = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    (keyStore.getKey("guardia_guardian_pin", null) as? SecretKey)?.let { return it }
    return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").apply {
      init(KeyGenParameterSpec.Builder("guardia_guardian_pin", KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
        .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build())
    }.generateKey()
  }

  private fun deleteGuardianKey() {
    val keyStore = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    if (keyStore.containsAlias("guardia_guardian_pin")) keyStore.deleteEntry("guardia_guardian_pin")
  }

  private fun derivePin(pin: String, salt: ByteArray): ByteArray {
    val mac = Mac.getInstance("HmacSHA256").apply { init(SecretKeySpec(pin.toByteArray(Charsets.UTF_8), "HmacSHA256")) }
    val block = mac.doFinal(salt + byteArrayOf(0, 0, 0, 1))
    val result = block.copyOf()
    var previous = block
    repeat(119_999) {
      previous = mac.doFinal(previous)
      for (index in result.indices) result[index] = (result[index].toInt() xor previous[index].toInt()).toByte()
    }
    return result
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

  private fun hasUsageAccess(): Boolean {
    val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    return appOps.checkOpNoThrow(
      AppOpsManager.OPSTR_GET_USAGE_STATS,
      Process.myUid(),
      context.packageName
    ) == AppOpsManager.MODE_ALLOWED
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

  @Synchronized
  private fun getContinuityReport(packageName: String): Map<String, Any?> {
    val now = System.currentTimeMillis()
    val preferences = context.getSharedPreferences("guardia_continuity", Context.MODE_PRIVATE)
    val key = "checkpoint:$packageName"
    val previousWallTime = preferences.getLong("$key:wall", 0L)
    val previousElapsedTime = preferences.getLong("$key:elapsed", 0L)
    val previousZone = preferences.getString("$key:zone", null)
    val previousBootCount = preferences.getInt("$key:boot", -1)
    var accumulatedDuration = preferences.getLong("$key:duration", 0L)
    val dailyDurations = preferences.getString("$key:days", "").orEmpty()
      .split(',')
      .filter { it.contains('=') }
      .associate { entry -> entry.substringBefore('=') to (entry.substringAfter('=').toLongOrNull() ?: 0L) }
      .toMutableMap()
    val previousSessionStart = preferences.getLong("$key:session", -1L).takeIf { it >= 0L }
    var resetBoundary = preferences.getLong("$key:resetBoundary", -1L).takeIf { it >= 0L }
    val zone = java.util.TimeZone.getDefault().id
    val bootCount = readBootCount()
    val checkpointValid = previousWallTime > 0L && previousElapsedTime > 0L
    val clockChanged = checkpointValid &&
      (now < previousWallTime || SystemClock.elapsedRealtime() < previousElapsedTime ||
        kotlin.math.abs((now - previousWallTime) -
          (SystemClock.elapsedRealtime() - previousElapsedTime)) > 120_000L)
    val rebooted = checkpointValid && bootCount >= 0 && previousBootCount >= 0 && bootCount != previousBootCount
    val timezoneChanged = checkpointValid && previousZone != null && previousZone != zone
    val continuityReset = rebooted || clockChanged || timezoneChanged
    val savedSessionStart = previousSessionStart.takeUnless { continuityReset }
    var sessionStart: Long? = null
    val accessGranted = hasUsageAccess()
    // Replay the uncounted session to verify its opening event is still available.
    val start = if (checkpointValid) {
      val overlapStart = (minOf(previousWallTime, now) - 60_000L).coerceAtLeast(0L)
      minOf(savedSessionStart ?: overlapStart, overlapStart)
    }
      else Calendar.getInstance().apply {
        set(Calendar.HOUR_OF_DAY, 0)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
      }.timeInMillis
    val queryEnd = now
    var queryAvailable = false
    val events = mutableListOf<Map<String, Any>>()
    var missingBoundaryFrom = savedSessionStart

    if (accessGranted) {
      try {
        val manager = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
        val usageEvents = manager.queryEvents(start, queryEnd)
        if (usageEvents != null) {
          queryAvailable = true
          val event = UsageEvents.Event()
          while (usageEvents.hasNextEvent()) {
            usageEvents.getNextEvent(event)
            val typeName = eventTypeName(event.eventType)
            if (typeName == null || (event.packageName != packageName && !typeName.startsWith("SCREEN_") && !typeName.startsWith("KEYGUARD_"))) continue
            if (continuityReset) continue
            if (event.timeStamp >= previousWallTime) {
              events.add(mapOf("time" to event.timeStamp, "type" to typeName))
            }
            if (event.packageName != packageName ||
              event.timeStamp < (savedSessionStart ?: previousWallTime)) continue
            when (event.eventType) {
              UsageEvents.Event.ACTIVITY_RESUMED -> {
                if (event.timeStamp == savedSessionStart) missingBoundaryFrom = null
                val open = sessionStart
                if (open != null && event.timeStamp > open) {
                  missingBoundaryFrom = minOf(missingBoundaryFrom ?: open, open)
                }
                sessionStart = event.timeStamp
                resetBoundary = null
              }
              UsageEvents.Event.ACTIVITY_PAUSED,
              UsageEvents.Event.ACTIVITY_STOPPED -> {
                val open = sessionStart
                if (open != null && event.timeStamp >= open) {
                  accumulatedDuration += event.timeStamp - open
                  addDurationToLocalDays(dailyDurations, open, event.timeStamp)
                  sessionStart = null
                } else {
                  resetBoundary?.let { boundary ->
                    missingBoundaryFrom = minOf(missingBoundaryFrom ?: boundary, boundary)
                  }
                }
                resetBoundary = null
              }
            }
          }
          // A later unmatched close may belong to a session discarded by this reset.
          if (continuityReset) resetBoundary = queryEnd
        }
      } catch (_: SecurityException) {
        queryAvailable = false
      }
    }

    val gapReason = when {
      !accessGranted -> "Usage Access is not granted"
      !queryAvailable -> "Android did not return usage events for this window"
      !checkpointValid -> "Initial checkpoint has no earlier coverage to verify"
      rebooted -> "Device rebooted since the previous checkpoint"
      clockChanged -> "Wall clock changed or elapsed time did not match"
      timezoneChanged -> "Timezone changed since the previous checkpoint"
      missingBoundaryFrom != null -> "A foreground session boundary could not be verified"
      else -> null
    }
    val newIncompleteFrom = when {
      !accessGranted || !queryAvailable -> previousWallTime.takeIf { it > 0L } ?: start
      continuityReset -> minOf(previousSessionStart ?: previousWallTime, previousWallTime)
      !checkpointValid -> start
      else -> missingBoundaryFrom
    }
    val storedIncompleteFrom = preferences.getLong("$key:incompleteFrom", -1L)
    val storedIncompleteTo = preferences.getLong("$key:incompleteTo", -1L)
    val incompleteBounds = listOfNotNull(
      storedIncompleteFrom.takeIf { it >= 0L },
      storedIncompleteTo.takeIf { it >= 0L },
      newIncompleteFrom,
      queryEnd.takeIf { newIncompleteFrom != null || (storedIncompleteFrom >= 0L && storedIncompleteTo < 0L) }
    )
    val incompleteFrom = incompleteBounds.minOrNull()
    val incompleteTo = incompleteBounds.maxOrNull()
    val storedGapReason = preferences.getString("$key:incompleteReason", null)
    val checkpointAdvanced = accessGranted && queryAvailable
    val checkpoint = if (checkpointAdvanced) queryEnd else previousWallTime.takeIf { it > 0L }
    if (checkpointAdvanced) {
      preferences.edit()
        .putLong("$key:wall", queryEnd)
        .putLong("$key:elapsed", SystemClock.elapsedRealtime())
        .putString("$key:zone", zone)
        .putInt("$key:boot", bootCount)
        .putLong("$key:duration", accumulatedDuration)
        .putLong("$key:session", sessionStart ?: -1L)
        .putLong("$key:resetBoundary", resetBoundary ?: -1L)
        .putString("$key:days", dailyDurations.entries.joinToString(",") { "${it.key}=${it.value}" })
        .putLong("$key:incompleteFrom", incompleteFrom ?: -1L)
        .putLong("$key:incompleteTo", incompleteTo ?: -1L)
        .putString("$key:incompleteReason", gapReason ?: storedGapReason)
        .apply()
    } else if (newIncompleteFrom != null) {
      preferences.edit()
        .putLong("$key:incompleteFrom", incompleteFrom ?: newIncompleteFrom)
        .putLong("$key:incompleteTo", incompleteTo ?: queryEnd)
        .putString("$key:incompleteReason", gapReason ?: storedGapReason)
        .apply()
    }

    return mapOf(
      "packageName" to packageName,
      "queryStartMs" to start,
      "queryEndMs" to queryEnd,
      "timezone" to zone,
      "accessGranted" to accessGranted,
      "queryAvailable" to queryAvailable,
      "checkpointMs" to checkpoint,
      "checkpointAdvanced" to checkpointAdvanced,
      "confirmedDurationMs" to accumulatedDuration,
      "confirmedByLocalDateMs" to dailyDurations,
      "incompleteFromMs" to incompleteFrom,
      "incompleteToMs" to incompleteTo,
      "gapReason" to (gapReason ?: storedGapReason),
      "clockChanged" to clockChanged,
      "rebooted" to rebooted,
      "timezoneChanged" to timezoneChanged,
      "events" to events
    )
  }

  private fun readBootCount(): Int = try {
    if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.N) {
      android.provider.Settings.Global.getInt(context.contentResolver, android.provider.Settings.Global.BOOT_COUNT, -1)
    } else -1
  } catch (_: Exception) { -1 }

  private fun addDurationToLocalDays(durations: MutableMap<String, Long>, start: Long, end: Long) {
    var cursor = start
    while (cursor < end) {
      val day = Calendar.getInstance().apply { timeInMillis = cursor }
      val dayKey = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.ROOT).apply {
        timeZone = day.timeZone
      }.format(java.util.Date(cursor))
      val nextDay = (day.clone() as Calendar).apply {
        add(Calendar.DAY_OF_MONTH, 1)
        set(Calendar.HOUR_OF_DAY, 0)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
      }.timeInMillis
      val segmentEnd = minOf(end, nextDay)
      durations[dayKey] = (durations[dayKey] ?: 0L) + (segmentEnd - cursor)
      cursor = segmentEnd
    }
  }

  private fun eventTypeName(type: Int): String? = when (type) {
    UsageEvents.Event.ACTIVITY_RESUMED -> "ACTIVITY_RESUMED"
    UsageEvents.Event.ACTIVITY_PAUSED -> "ACTIVITY_PAUSED"
    UsageEvents.Event.ACTIVITY_STOPPED -> "ACTIVITY_STOPPED"
    UsageEvents.Event.MOVE_TO_FOREGROUND -> "MOVE_TO_FOREGROUND"
    UsageEvents.Event.MOVE_TO_BACKGROUND -> "MOVE_TO_BACKGROUND"
    UsageEvents.Event.SCREEN_INTERACTIVE -> "SCREEN_INTERACTIVE"
    UsageEvents.Event.SCREEN_NON_INTERACTIVE -> "SCREEN_NON_INTERACTIVE"
    UsageEvents.Event.KEYGUARD_SHOWN -> "KEYGUARD_SHOWN"
    UsageEvents.Event.KEYGUARD_HIDDEN -> "KEYGUARD_HIDDEN"
    else -> null
  }
}
