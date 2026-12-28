# Issue 3: Monitoring continuity evidence

Use this record with the Android capability probe. The results below are from a BlueStacks Android guest, not a physical-device run. Physical-device behavior remains unverified.

## Device details

| Field | Value |
| --- | --- |
| Manufacturer and model | BlueStacks guest reports OnePlus NE2211 |
| Android version and API | Android 9, API 28 |
| Guardia build | EAS development build `6896a90a-1923-4fbe-8097-87f972a5bd41`, app 1.0.0, SDK 57 |
| Date and timezone | 2026-12-28, Asia/Manila |
| Usage Access granted | Granted for baseline; revoke and restore also checked |

## Test matrix

Run each row separately with one selected, nonessential launcher app. Use a stopwatch to time foreground use. Refresh the probe after each interruption and once again without using the test app. Save a screenshot of the continuity card for each run.

| Scenario | Steps | Expected evidence | Result |
| --- | --- | --- | --- |
| Foreground baseline and repeat refresh | Record the checkpoint. Use the test app, return to Guardia, refresh twice. | Event times and confirmed duration appear. The second refresh does not add the same interval again. | Passed on BlueStacks: 9 seconds were recovered, then a later session raised the total to 89 seconds. A refresh with no new events kept 89 seconds. Initial coverage remained incomplete. |
| Background | Background Guardia while using the test app. | Recovered foreground events and duration, or a visible incomplete interval. | Partially checked on BlueStacks during process-stop and screen-off trials. The probe recovered use after Guardia was stopped and did not count the 15 seconds with the display off. |
| Battery Saver | Enable Battery Saver, repeat the background test, then restore the setting. | Same evidence recorded, including any delay or gap. | Passed on BlueStacks: confirmed use rose from 175 to 200 seconds; no new gap appeared. Battery Saver was restored off. |
| Process kill | Force stop Guardia, use the test app, relaunch Guardia, refresh. | Persisted checkpoint is shown and any unverified interval is labeled incomplete. | Passed on BlueStacks: the checkpoint survived force-stop; recovered use raised the total from 89 to 150 seconds. A repeat refresh kept 150 seconds. |
| Reboot | Record the checkpoint, reboot, unlock the device, use the test app, relaunch Guardia and refresh. | Reboot is detected when Android exposes boot count. Any interval Guardia cannot verify remains incomplete. | Blocked: after `adb reboot`, the Android guest stayed offline on ADB. Restart BlueStacks and rerun this scenario. |
| Local midnight | Use the test app across local midnight, then refresh. | Confirmed usage is attributable to both local dates without duplicate duration. | Not tested |
| Timezone change | Record the current timezone, change it, use the test app and refresh. | Timezone change is detected and affected time is marked incomplete. | Not tested |
| Clock forward and backward | In separate runs, change the system clock forward and backward, use the app, and refresh. | Clock discontinuity is detected. No negative or duplicated duration is counted across the change. | Not tested |
| Usage Access revoked | Revoke access, use the test app, return to Guardia and refresh. Restore access and refresh again. | Access loss is visible and the unobserved interval remains incomplete until verified. | Passed on BlueStacks: status changed to Not granted, confirmed duration stayed at 200 seconds, and the report showed `Usage Access is not granted` without advancing the checkpoint. Access was restored. |

## Limitations to record

- Android usage events are system-provided history, not a guarantee that Guardia was continuously running or that every device reports identical boundaries.
- Android retains usage events for a limited period. Event queries can return no data before the first unlock after reboot on Android 11 and later.
- OEM battery management may defer or alter event availability. Record the manufacturer, model, API level, Battery Saver state and outcome for each device.
- If a start or end event is missing, do not infer zero usage. Keep the interval marked incomplete and report the observed evidence.
- Midnight attribution and timezone or wall-clock changes need confirmation on each tested device. The probe reports confirmed duration by local date, but those date boundaries and totals still need device confirmation.

## Results summary

These are emulator results only. The initial report correctly marked earlier coverage incomplete, but its displayed incomplete interval extended through later verified checkpoints. Manual testing also found that a recovered session's daily total lagged the cumulative duration until the next refresh. The working tree now pins the incomplete interval and synchronizes the per-day total; the updated native build still needs manual verification. Reboot and date/time boundary checks still need to run after BlueStacks reconnects, and the full matrix needs a physical Android device. Keep `Blocked` and `Not tested` rows unchecked in GitHub.
