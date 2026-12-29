# Adult cloud and local device data boundary

**Scope:** Milestone 2, Issue #1 / repository Issue #6. This document freezes the data boundary and lifecycle policy before the next issue defines typed account API shapes and mocks. The current repository is still the Android capability probe; no Supabase account service or family-profile store is implemented.

**Review status:** Internally reviewed from both frontend and backend perspectives against the project plans. This is a personal project with one developer, so no separate owner sign-off is required.

## Boundary principles

1. The cloud has adult account identity, legal-document receipts, and minimal adult privacy/support-request metadata only. Support requests use a fixed topic code, not free text.
2. Child and household monitoring data stays on the device. It is not synchronized, logged, or sent to analytics.
3. Supabase Auth owns adult authentication credentials. Guardia does not copy passwords, verification links, recovery tokens, or guardian PINs into application tables.
4. Android Usage Access is a system permission and is separate from the app's optional monitoring consent.
5. Local monitoring remains usable offline when local consent and Android permission are still valid. Cloud workflows show pending/unavailable states until the server confirms them.

## Data inventory

| Data category | Location | Allowed contents and purpose | Retention / deletion |
| --- | --- | --- | --- |
| Adult authentication | Supabase Auth; short-lived session material on device using platform-protected storage | Verified adult email and Supabase user ID. Use Supabase-managed authentication and recovery. Never copy credentials or tokens into app-owned records, logs, or analytics. | Supabase account lifecycle. Clear local session material on sign-out or account deletion. |
| Adult account metadata | Cloud `adult_accounts`, keyed to `auth.users` | Minimum account fields needed by adult account workflows. Do not add child/profile fields, app identifiers, budgets, or usage summaries. | Keep while the adult account is active; delete with the confirmed cloud account-deletion job. |
| Legal-document receipts | Cloud, immutable adult-owned records | Adult account ID, document/receipt type, document version, and accepted timestamp in UTC. Do not include device IDs, IP addresses, child information, or usage unless a separately approved legal requirement demands it. | Keep while the account is active. On confirmed account deletion, delete the receipt unless a documented legal obligation requires retention; any exception must retain only required fields for a recorded period. |
| Adult privacy/support requests | Cloud, adult-owned request record | Request ID/idempotency key, adult owner, request kind/topic code, status, and created/updated timestamps. Support requests use a fixed topic code only. Keep private processing data server-side. Request payloads must not contain free text, local profiles, app inventory, or usage. | Retain only until the request reaches a terminal state plus 30 days for support/audit, then delete the request record and idempotency key unless a documented legal obligation requires a specific exception. |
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
- Privacy-request metadata has a 30-day post-completion support/audit window. Legal receipts are kept during account life and deleted on confirmed account deletion by default. Any legally required retention exception must document its legal basis, fields, and end date; the project must verify applicable requirements before public release.
- Account deletion must distinguish local-device cleanup from server-confirmed cloud deletion and from any documented legal-retention exception.

## Frontend and backend review checklist

| Review area | Decision to validate | Status |
| --- | --- | --- |
| Frontend | Separate adult legal acknowledgement and local monitoring consent; local-only child flows work offline; sign-out/reset/delete states are distinct and visibly report pending versus completed. | Reviewed internally against the frontend plan. |
| Backend | Cloud schema allowlist is adult-only; ownership derives from the authenticated adult; RLS and server-only processing protect legal receipts and privacy jobs; deletion/export jobs are idempotent and exclude child/device data. | Reviewed internally against the backend plan. |
| Privacy/legal | Default retention policy is specified above; verify any jurisdiction-specific exception before public release. | Product policy recorded; applicable obligations still need checking before a public release. |

The next Milestone 2 issue should define the TypeScript account API contract, typed statuses/errors, and mocks against this boundary; it should not widen the cloud allowlist without an explicit reviewed decision.
