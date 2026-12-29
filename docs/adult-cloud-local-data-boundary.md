# Adult cloud and local device data boundary

**Scope:** Milestone 2, Issue #1 / repository Issue #6. This document freezes the data boundary and lifecycle policy before the next issue defines typed account API shapes and mocks. The current repository is still the Android capability probe; no Supabase account service or family-profile store is implemented.

**Review status:** Drafted against the frontend and backend project plans. Frontend-owner and backend-owner sign-off is pending PR review.

## Boundary principles

1. The cloud has adult account identity, legal-document receipts, and adult privacy-request metadata only.
2. Child and household monitoring data stays on the device. It is not synchronized, logged, or sent to analytics.
3. Supabase Auth owns adult authentication credentials. Guardia does not copy passwords, verification links, recovery tokens, or guardian PINs into application tables.
4. Android Usage Access is a system permission and is separate from the app's optional monitoring consent.
5. Local monitoring remains usable offline when local consent and Android permission are still valid. Cloud workflows show pending/unavailable states until the server confirms them.

## Data inventory

| Data category | Location | Allowed contents and purpose | Retention / deletion |
| --- | --- | --- | --- |
| Adult authentication | Supabase Auth; short-lived session material on device using platform-protected storage | Verified adult email and Supabase user ID. Use Supabase-managed authentication and recovery. Never copy credentials or tokens into app-owned records, logs, or analytics. | Supabase account lifecycle. Clear local session material on sign-out or account deletion. |
| Adult account metadata | Cloud `adult_accounts`, keyed to `auth.users` | Minimum account fields needed by adult account workflows. Do not add child/profile fields, app identifiers, budgets, or usage summaries. | Keep while the adult account is active; delete with the confirmed cloud account-deletion job. |
| Legal-document receipts | Cloud, immutable adult-owned records | Adult account ID, document/receipt type, document version, and accepted timestamp in UTC. Do not include device IDs, IP addresses, child information, or usage unless a separately approved legal requirement demands it. | Preserve while the account is active and for the approved legal evidence period after deletion. Exact duration requires privacy/legal-owner approval before production. |
| Adult privacy requests | Cloud, adult-owned request record | Request ID/idempotency key, adult owner, request kind, status, and created/updated timestamps. Keep private processing data server-side. Request payloads must not contain local profiles or usage. | Keep the minimum metadata needed to process and audit the request for an owner-approved period; exact duration is a production gate. |
| Child profiles and aliases | Local device only | Up to five local child aliases/profiles and their per-profile settings. Do not require a child's legal name, email, or cloud identity. | Delete on local reset, explicit sign-out cleanup, or confirmed account-deletion cleanup on the device. |
| Guardian PIN and gate state | Local device only, platform-protected storage | PIN verification material, lockout state, and authorization state. Native checks protect privileged writes; never send the PIN or recovery material to Supabase. | Clear on local reset, explicit sign-out cleanup, or account-deletion cleanup. |
| App inventory and selections | Local device only | Launcher-visible app/package identifiers and the adult's local selection choices. Do not upload or include them in logs/analytics. | Clear on local reset, sign-out cleanup, or account-deletion cleanup. |
| Budgets, settings, and overrides | Local device only | Per-profile daily budgets, appearance/settings, and time-limited overrides. | Keep until changed or local state is reset; expire overrides at local midnight as specified by the plan. |
| Monitoring consent and Android permission state | Local device only | Separate optional consent state/version/time and current Android Usage Access status. Consent does not imply Android permission, and Android permission does not imply consent. | On withdrawal, stop monitoring immediately and delete monitoring-derived local data in the same local transaction. Retain profiles and budgets unless the adult also resets them. |
| Usage aggregates and checkpoints | Local device only | Confirmed daily aggregates, reliable checkpoints, and incomplete-gap metadata needed for local views/reconciliation. Raw Android usage-event windows are processed locally and are not uploaded. | Keep up to 30 days of aggregates, then delete expired rows transactionally. Local reset and account-deletion cleanup remove the remaining aggregates/checkpoints. |

## Lifecycle decisions

### Consent and access loss

- Present adult-facing terms/document acknowledgement separately from optional local monitoring consent.
- Do not start monitoring until the adult consents and Android Usage Access is granted.
- On consent withdrawal, stop collection first, then atomically clear monitoring aggregates and checkpoints. Keep profile and budget configuration unless the adult also chooses local reset.
- If Android Usage Access is revoked without consent withdrawal, pause collection, preserve the last reliable checkpoint, show the gap as incomplete, and resume only after access is restored. Never present the unobserved interval as zero.

### Sign-out and local reset

- Explicit sign-out stops monitoring, clears the local auth session, and transactionally clears this adult's local household state. It does not delete the Supabase account or legal receipts.
- A local reset performs the same device-state clear while leaving the adult cloud account signed in. Require guardian confirmation and report local completion only after the transaction succeeds.
- When sign-out is initiated offline, clear device state immediately. Report remote session invalidation as pending until connectivity permits confirmation; do not hold local child/usage data solely to complete remote sign-out.

### Cloud export and account deletion

- Adult cloud export contains only the adult account fields, legal receipts, and privacy-request data permitted by the cloud allowlist. A local device export is separate and remains on-device unless the adult explicitly exports it.
- Account deletion is an authenticated, idempotent server job. Stop monitoring and clear local household data after the adult confirms deletion. Show request status until the server confirms cloud deletion; do not equate a queued request with completed deletion.
- Keep the minimum privacy-request audit record and legal receipt only for their approved retention periods. Do not delete or retain extra device/child data as part of the cloud job.

### Offline behavior

- Local profiles, budgets, existing usage views, and configured monitoring continue offline if local consent and Android permission remain valid.
- Email verification, account recovery, cloud export, and cloud deletion require connectivity. Show clear unavailable or pending states; retry privacy jobs with the same idempotency key after reconnecting.
- On reconnect, reconcile adult account invalidation before enabling cloud-only workflows. Do not upload local profiles, app selections, budgets, or usage as part of reconciliation.

## Retention and legal receipt requirements

- Local usage aggregates have a 30-day maximum retention window, as specified in the development plan. Expiry must be enforced by local cleanup, not only hidden from the UI.
- Legal receipts are immutable and must identify the adult account, document type/version, and acceptance time. They are not the monitoring-consent record.
- The project plans do not provide a jurisdiction or an approved numeric retention period for cloud legal receipts or privacy-request audit metadata. The policy is to retain only for the active account plus the minimum approved legal/audit period, then delete or irreversibly unlink. A privacy/legal owner must approve the numeric period before production deployment; no duration is inferred here.
- Account deletion must distinguish local-device cleanup from server-confirmed cloud deletion and from any legally required retained receipt/request metadata.

## Frontend and backend review checklist

| Review area | Decision to validate | Status |
| --- | --- | --- |
| Frontend | Separate adult legal acknowledgement and local monitoring consent; local-only child flows work offline; sign-out/reset/delete states are distinct and visibly report pending versus completed. | Pending frontend-owner review. |
| Backend | Cloud schema allowlist is adult-only; ownership derives from the authenticated adult; RLS and server-only processing protect legal receipts and privacy jobs; deletion/export jobs are idempotent and exclude child/device data. | Pending backend-owner review. |
| Privacy/legal | Approve post-deletion retention durations for legal receipts and privacy-request audit metadata before production. | Pending owner approval. |

The next Milestone 2 issue should define the TypeScript account API contract, typed statuses/errors, and mocks against this boundary; it should not widen the cloud allowlist without an explicit reviewed decision.
