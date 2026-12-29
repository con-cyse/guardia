# Android capability evidence and release decision

This record closes the Foundation and Android Capability Spike by separating observed results from untested release coverage. Detailed scenario results remain in [Issue #3 continuity evidence](issue-3-monitoring-continuity.md) and the [Issue #4 notification and break assessment](issue-4-notification-assessment.md).

## Device and API evidence matrix

| Device / source | Android / API | Build or evidence | Area | Result |
| --- | --- | --- | --- | --- |
| BlueStacks guest reporting OnePlus NE2211 | Android 9 / API 28 | Continuity evidence spans multiple EAS development builds; per-scenario build IDs are unspecified except where the Issue #3 record names them. Notification assessment build from commit `eba454c`. | App discovery and Usage Access evidence from the capability spike; continuity including foreground sessions, repeat queries, Battery Saver, process stop, reboot, midnight, clock/timezone change and Usage Access revocation | Pass in the documented BlueStacks runs; see Issue #3 record for per-scenario results and limits. |
| BlueStacks guest reporting OnePlus NE2211 | Android 9 / API 28 | Notification assessment development build | Local notification foreground/background delivery, notification disable/restore in Settings, in-app break preview and acknowledgement | Pass; see Issue #4 record. Android 9 has no Android 13 runtime notification prompt. |
| INFINIX X6852 (recorded in the Issue #2 PR) | Android 16 / API 36 | Merged Issue #2 PR verification record | Usage Access grant/revocation, app selection, essential-app lock, foreground/screen-off comparison and launcher-visible app discovery | Pass as recorded in the PR verification list. Notification permission and break behavior were not part of that record. |
| Physical phone, model not recorded by user | Android 16 / API 36 (user-reported) | User reports the current development build opens and performs well, and confirms Android 16 notification-specific checks were completed; build ID not recorded | App launch and notification permission/delivery checks | Pass, user-reported. The individual permission and delivery outcomes were not recorded. Continuity interruption scenarios are **Not tested / not reported** for this device. |
| Untested Android API levels | API 24–27 and 29–35 | No device run recorded | Full capability and OEM behavior | Not tested. |

Treat the INFINIX run and the current phone report as separate evidence; the current phone's model has not been confirmed to be the same device.

## Android release decision

- **Supported Android version range (release policy):** Android 7.0+ (API 24+), matching the minimum Android version listed for Expo SDK 57. This is the declared platform support range, not a claim that every API level or device is verified. [Expo SDK 57 platform support](https://docs.expo.dev/versions/v57.0.0/).
- **Provisional minimum test target:** API 28. This is the QA baseline for the current matrix, not the supported-version boundary.
- Keep API 36 as the second target, using the physical Android 16 phone for app launch and general smoke checks. Record its model and build ID when available.
- Do not claim complete Android 7+ or OEM-wide validation from the tested endpoints. API 24–27, API 29–35 and additional OEMs remain unverified; expand the matrix before broad release.
- Use local Android Usage Stats for monitoring. Treat only event-covered intervals as confirmed; preserve incomplete gaps instead of reporting zero usage.
- Show the break inside Guardia while the app is open. In the background, use an ordinary local notification and let the user decide whether to return. Do not use an overlay, forced activity launch, exact alarm or full-screen intent for the MVP.

## Consent and permission-loss decisions

- Explain why Usage Access is needed, then send the user to Android Settings to grant it. Recheck when Guardia returns to the foreground.
- If Usage Access is denied or revoked, pause new monitoring, retain the last reliable checkpoint, and mark the unobserved interval incomplete. Do not backfill it as zero.
- Explain notification permission when the user enables reminders. If notification permission is denied or revoked, show that reminders are unavailable and keep the in-app break experience usable. Do not claim a background reminder was delivered.
- Keep monitoring checkpoints and usage totals local to the device for this capability-spike release scope.

## Verification and follow-ups

- `npx expo lint` — pass.
- `npx tsc --noEmit` — pass.
- `git diff --check` — pass.
- Follow up **[#3](https://github.com/con-cyse/guardia/issues/3)** for physical-device continuity, restart, timezone/clock and OEM battery-management evidence. BlueStacks coverage does not establish behavior on the user's Android 16 phone.
- The Android 13+ notification permission and delivery checks are now recorded as user-reported passes on Android 16; see **[#4](https://github.com/con-cyse/guardia/issues/4)** for the assessment. The phone model, build ID and per-step outcomes were not recorded.
- API 24–27, API 29–35 and additional OEM matrix coverage remain explicit release limitations; create a separate follow-up if the release requires validation outside API 28 and API 36.
