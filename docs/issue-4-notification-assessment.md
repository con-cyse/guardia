# Issue #4: Notification and break assessment

## Scope

This assessment covers a local Android notification reminder and a break experience shown inside Guardia. It does not add remote push notifications, exact alarms, a foreground service, or an overlay.

## Implementation

- Added an Android notification assessment card to the capability probe.
- The card shows notification permission status, requests permission when supported, schedules a local reminder 30 seconds later, and reports receipt or opening while Guardia is active.
- Added an in-app break preview with an acknowledgement action.
- The notification is a regular reminder. Android does not let an ordinary app reliably force its break screen over another app, so the background experience remains a notification.

## Verification evidence

| Check | Result | Device / notes |
| --- | --- | --- |
| Build and install development APK | Pass | EAS development APK installed on BlueStacks OnePlus NE2211 guest, Android 9 (API 28). |
| Foreground local notification | Pass | Scheduled the 30-second test reminder with Guardia open; the app reported receipt. |
| Background local notification | Pass | Scheduled the reminder, sent Guardia to the background, and confirmed the notification in Android notification state. |
| Notification denial and recovery | Pass | On API 28, disabled Guardia notifications in Android Settings; the probe showed `Denied; change it in Settings` and disabled reminder scheduling. Restored notifications and confirmed `Allowed` and scheduling re-enabled. |
| Android 13+ notification permission and delivery | Pass, user-reported | The user confirmed these notification-specific checks were completed on an Android 16/API 36 phone and reports that the app performs well. The phone model, build ID and step-by-step outcomes were not recorded. |
| Break preview and acknowledgement | Pass | Opened the in-app preview and tapped `Acknowledge break`; the preview closed. |

The EAS test build was produced from commit `eba454c`. `npx expo lint`, `npx tsc --noEmit`, and `git diff --check` passed after the implementation changes.

## Platform and Play review

Expo SDK 57 supports local notifications. Android 13 (API 33) and later require the runtime `POST_NOTIFICATIONS` permission; the prompt is associated with notification channel setup. Android 8 (API 26) and later use notification channels. The app should explain the reminder before requesting permission and should still offer its in-app break experience when notifications are denied.

Android restricts background activity launches. The MVP should not open or force a break screen over another app. Avoid full-screen intent and exact-alarm permissions for this use case: they are unnecessary for a normal reminder and full-screen intent access is restricted by Google Play to qualifying alarm and calling use cases. Confirm the final Play Console Data safety answers and user-facing permission rationale as part of release submission.

## MVP recommendation

1. Keep reminders local and user-configured, with one clearly named notification channel.
2. Request notification permission when the user enables reminders, after a short explanation.
3. If denied, show the break only while Guardia is open and provide a route to Android notification settings.
4. When Guardia is backgrounded, send an ordinary notification and let the user decide whether to return to Guardia.
5. Do not promise exact delivery timing or enforce a break over another app.

## Remaining manual check

Android 13+ notification permission and delivery checks were reported complete on the user's Android 16/API 36 phone. The phone model, build ID and individual results were not recorded. Android 9/API 28 outcomes are documented above; Android API 29–35 and additional OEM/device combinations remain untested.
