# Issue 3: Monitoring continuity evidence

Use this record with the Android capability probe. These checks require an Android development build and a physical device. The current code implementation does not count as device evidence.

## Device details

| Field | Value |
| --- | --- |
| Manufacturer and model | Not tested |
| Android version and API | Not tested |
| Guardia build | Not tested |
| Date and timezone | Not tested |
| Usage Access granted | Not tested |

## Test matrix

Run each row separately with one selected, nonessential launcher app. Use a stopwatch to time foreground use. Refresh the probe after each interruption and once again without using the test app. Save a screenshot of the continuity card for each run.

| Scenario | Steps | Expected evidence | Result |
| --- | --- | --- | --- |
| Foreground baseline and repeat refresh | Record the checkpoint. Use the test app for 2 minutes, return to Guardia, refresh twice. | Event times and confirmed duration appear. The second refresh does not add the same interval again. | Not tested |
| Background | Repeat with Guardia backgrounded while using the test app. | Recovered foreground events and duration, or a visible incomplete interval. | Not tested |
| Battery Saver | Enable Battery Saver, repeat the background test, then restore the setting. | Same evidence recorded, including any delay or gap. | Not tested |
| Process kill | Force stop Guardia from Android Settings, use the test app, relaunch Guardia, refresh. | Persisted checkpoint is shown and any unverified interval is labeled incomplete. | Not tested |
| Reboot | Record the checkpoint, reboot, unlock the device, use the test app, relaunch Guardia and refresh. | Reboot is detected when Android exposes boot count. Any interval Guardia cannot verify remains incomplete. | Not tested |
| Local midnight | Use the test app across local midnight, then refresh. | Confirmed usage is attributable to both local dates without duplicate duration. | Not tested |
| Timezone change | Record the current timezone, change it, use the test app and refresh. | Timezone change is detected and affected time is marked incomplete. | Not tested |
| Clock forward and backward | In separate runs, change the system clock forward and backward, use the app, and refresh. | Clock discontinuity is detected. No negative or duplicated duration is counted across the change. | Not tested |
| Usage Access revoked | Revoke access, use the test app, return to Guardia and refresh. Restore access and refresh again. | Access loss is visible and the unobserved interval remains incomplete until verified. | Not tested |

## Limitations to record

- Android usage events are system-provided history, not a guarantee that Guardia was continuously running or that every device reports identical boundaries.
- Android retains usage events for a limited period. Event queries can return no data before the first unlock after reboot on Android 11 and later.
- OEM battery management may defer or alter event availability. Record the manufacturer, model, API level, Battery Saver state and outcome for each device.
- If a start or end event is missing, do not infer zero usage. Keep the interval marked incomplete and report the observed evidence.
- Midnight attribution and timezone or wall-clock changes need confirmation on each tested device. The probe reports confirmed duration by local date, but those date boundaries and totals still need device confirmation.

## Results summary

No physical-device scenarios have been run in the current workspace. Add measured durations, checkpoint timestamps, incomplete intervals and device-specific behavior above after testing. Keep any `Not tested` rows unchecked in GitHub.
