# Issue 3: Monitoring continuity evidence

Use this record with the Android capability probe. The results below are from a BlueStacks Android guest, not a physical-device run. Physical-device behavior remains unverified.

## Device details

| Field | Value |
| --- | --- |
| Manufacturer and model | BlueStacks guest reports OnePlus NE2211 |
| Android version and API | Android 9, API 28 |
| Guardia build | EAS development build `73f3cbf9-a23e-4725-b228-2ca63eb94924`, app 1.0.0, SDK 57. Earlier builds `6896a90a-1923-4fbe-8097-87f972a5bd41` and `6cf93d47-f2d3-4a9c-833b-8df6f40c9c65` were used for the initial matrix. |
| Date and timezone | 2026-12-28, Asia/Manila |
| Usage Access granted | Granted for baseline; revoke and restore also checked |

## Test matrix

Run each row separately with one selected, nonessential launcher app. Use a stopwatch to time foreground use. Refresh the probe after each interruption and once again without using the test app. Save a screenshot of the continuity card for each run.

| Scenario | Steps | Expected evidence | Result |
| --- | --- | --- | --- |
| Foreground baseline and repeat refresh | Record the checkpoint. Use the test app, return to Guardia, refresh twice. | Event times and confirmed duration appear. The second refresh does not add the same interval again. | Passed on BlueStacks: 9 seconds were recovered, then a later session raised the total to 89 seconds. A refresh with no new events kept 89 seconds. Initial coverage remained incomplete. |
| Final build daily sync and repeat query | Use the test app, reopen Guardia, select it again, then reopen Guardia and query once more without using the test app. | The daily total includes the newly recovered session immediately. The repeat query returns no duplicate duration. | Passed on final build `73f3cbf9-a23e-4725-b228-2ca63eb94924`: the report immediately showed 312 seconds total, split into 266 seconds on 2026-12-28 and 46 seconds on 2026-12-29. After force-stopping and reopening Guardia, the query returned 0 events and retained 312 seconds and both daily totals. The incomplete interval endpoint remained pinned at 2026-12-28 3:12:13 PM. |
| Background | Background Guardia while using the test app. | Recovered foreground events and duration, or a visible incomplete interval. | Partially checked on BlueStacks during process-stop and screen-off trials. The probe recovered use after Guardia was stopped and did not count the 15 seconds with the display off. |
| Battery Saver | Enable Battery Saver, repeat the background test, then restore the setting. | Same evidence recorded, including any delay or gap. | Passed on BlueStacks: confirmed use rose from 175 to 200 seconds; no new gap appeared. Battery Saver was restored off. |
| Process kill | Force stop Guardia, use the test app, relaunch Guardia, refresh. | Persisted checkpoint is shown and any unverified interval is labeled incomplete. | Passed on BlueStacks: the checkpoint survived force-stop; recovered use raised the total from 89 to 150 seconds. A repeat refresh kept 150 seconds. |
| Reboot | Record the checkpoint, reboot, unlock the device, use the test app, relaunch Guardia and refresh. | Reboot is detected when Android exposes boot count. Any interval Guardia cannot verify remains incomplete. | Passed on BlueStacks: after the guest restarted, Guardia detected the reboot, retained 200 confirmed seconds, and kept 200 seconds on repeat refresh. |
| Local midnight | Use the test app across local midnight, then refresh. | Confirmed usage is attributable to both local dates without duplicate duration. | Passed on BlueStacks: the guest was set to 11:59 PM on 2026-12-28, then the test app stayed foreground across midnight. The report attributed 235 seconds to 2026-12-28 and 46 seconds to 2026-12-29 (281 seconds total). |
| Timezone change | Record the current timezone, change it, use the test app and refresh. | Timezone change is detected and affected time is marked incomplete. | Passed on BlueStacks: changing Asia/Manila to America/Los_Angeles produced the timezone-change warning and retained 200 confirmed seconds. Automatic timezone was restored to Asia/Manila. |
| Clock forward and backward | In separate runs, change the system clock forward and backward, use the app, and refresh. | Clock discontinuity is detected. No negative or duplicated duration is counted across the change. | Passed on BlueStacks: forward and backward guest-clock jumps produced the wall-clock warning; confirmed duration remained 200 seconds through the discontinuities. Automatic date/time was restored. |
| Usage Access revoked | Revoke access, use the test app, return to Guardia and refresh. Restore access and refresh again. | Access loss is visible and the unobserved interval remains incomplete until verified. | Passed on BlueStacks: status changed to Not granted, confirmed duration stayed at 200 seconds, and the report showed `Usage Access is not granted` without advancing the checkpoint. Access was restored. |

## Limitations to record

- Android usage events are system-provided history, not a guarantee that Guardia was continuously running or that every device reports identical boundaries.
- Android retains usage events for a limited period. Event queries can return no data before the first unlock after reboot on Android 11 and later.
- OEM battery management may defer or alter event availability. Record the manufacturer, model, API level, Battery Saver state and outcome for each device.
- If a start or end event is missing, do not infer zero usage. Keep the interval marked incomplete and report the observed evidence.
- Midnight attribution and timezone or wall-clock changes need confirmation on each tested device. The probe reports confirmed duration by local date, but those date boundaries and totals still need device confirmation.

## Results summary

These are emulator results only. The initial report correctly marked earlier coverage incomplete, but its displayed incomplete interval extended through later verified checkpoints. Manual testing also found that a recovered session's daily total lagged the cumulative duration until the next refresh. The final native build now shows the daily update in the same report, keeps totals stable on a no-event repeat query, and pins the incomplete interval endpoint between detected gaps. A physical Android device is still needed to confirm OEM-specific behavior. Keep `Not tested` rows unchecked in GitHub.
