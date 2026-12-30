# Adult account API contract v1

**Scope:** Milestone 2, Issue #2 / repository Issue #7. This is the provider-neutral contract for adult account workflows. It defines types and behavior only; it does not connect Supabase or implement a mock service.

The contract is defined in [`adult-account.v1.ts`](../src/services/contracts/adult-account.v1.ts) and is constrained by the [adult cloud/local data boundary](adult-cloud-local-data-boundary.md). The contract exposes no child profile, alias, PIN, app inventory, budget, monitoring consent, or usage fields.

## Operations

| Operation | Input | Successful result | Important behavior |
| --- | --- | --- | --- |
| Read session | None | Signed out, verification required, or authenticated safe session view | Access/refresh tokens stay inside the auth adapter and platform-protected storage. |
| Sign up / sign in | Adult email and password | Verification-required or authenticated session | Unverified email cannot use authenticated cloud workflows. Passwords are passed only to Supabase Auth and never persisted/logged by Guardia. |
| Resend verification | Adult email | Accepted | Use a generic response so the UI does not disclose whether an address has an account. |
| Request recovery | Adult email | Accepted | Same anti-enumeration response regardless of account existence. |
| Complete recovery | One-time code and new password | Password updated | Consume code in memory; never log or persist it. |
| Sign out | None | Signed out plus remote invalidation state (`confirmed` or `pending`) | The app stops monitoring and clears local household state transactionally per Issue #6. The cloud gateway clears local auth material; it does not delete the cloud account. Offline sign-out succeeds locally and reports remote invalidation as pending. |
| Accept/list legal receipt | Document key/version; list has no input | Immutable receipt(s) with server acceptance time | The server derives account ownership from the authenticated session. A repeated acceptance of the same document version returns the existing receipt. |
| Create export/deletion request | Idempotency key | Owned request snapshot | Deletion is called only after adult confirmation. Completed export may return a private expiring download URL. Completed deletion means the server confirmed deletion. |
| Recover deletion completion | Original deletion idempotency key; no session required | Minimal deletion status (`queued`, `processing`, `completed` with timestamp, or `failed`) | The high-entropy original key authorizes lookup after account-session invalidation. Unknown or expired keys return `NOT_FOUND`. Return no account identity or unrelated request data. Retain the completion record through 30 days after the request reaches a terminal state, then remove it. |
| Create support request | Idempotency key and fixed topic code | Owned request snapshot | No free-text or attachment in v1, so child/device data cannot enter support payloads. |
| List/read other request status | None for list; request ID for one status | Only the authenticated adult's request snapshots | A request belonging to another adult is indistinguishable from not found. Deletion completion recovery is the sole no-session exception and is limited to the original key and deletion status. |

## Session and request states

`AdultSessionView` has `signed_out`, `verification_required`, and `authenticated` states. The authenticated view contains only adult account ID, verified email, and session expiry; provider tokens are not exposed to screens.

Privacy request states are `queued`, `processing`, `completed`, and `failed`. Only completed exports contain an expiring download link. A client must not show deletion as complete until the server returns the completed state. A network error or a local pending action is not server confirmation.

For account deletion, the service should return the terminal `completed` snapshot before invalidating the current session. If that response is lost, the client calls `getDeletionCompletion` with the original deletion idempotency key; the key is the narrowly scoped bearer capability for that lookup and does not restore or create a session. The server returns only the deletion status and, when completed, its timestamp. It retains this minimal completion record until 30 days after the request reaches a terminal state, matching the privacy-request retention rule in the data-boundary document. The client displays a terminal failure when the lookup returns a failed status and shows completion only when the lookup confirms it. An unavailable, `NOT_FOUND` (including expired record), queued, or processing result is not confirmation. The lookup is rate-limited and must not reveal adult identity or any other account data.

## Validation and ownership

- Normalize email for account lookup and validate format before submission. Password validation follows Supabase Auth policy; never put passwords in diagnostics.
- Accept only known legal document keys and versions. The server stamps `acceptedAt` in UTC; clients do not supply the owner or acceptance timestamp.
- Accept only the four v1 support topic codes defined in the TypeScript file. No support message body or attachment is sent.
- Privacy request IDs and ownership are generated/derived server-side. No operation accepts an `accountId`, `ownerId`, profile ID, package name, budget, or usage value as authority or request content.
- Server access checks use the authenticated adult identity. Database RLS and server-only processing must enforce the same ownership rule.

## Idempotency and retries

- Generate one random idempotency key for each adult export, deletion, or support action. For each mutation, the server looks up the idempotency record by authenticated adult and key only, then compares the stored operation and canonical request payload. During the 30-day replay window measured from the server’s first receipt, a matching operation and payload returns the original request ID/state; a different operation or payload (including reuse across export, deletion, and support) returns `IDEMPOTENCY_CONFLICT` and never creates another request. A retry immediately before the 30-day expiry returns the original request; a retry at or after expiry, while the request record remains within its approved retention period, returns `IDEMPOTENCY_KEY_EXPIRED` and never creates a new request. The separate `getDeletionCompletion` lookup is read-only and can return only deletion status; it remains available until 30 days after that deletion request reaches a terminal state, including after session invalidation.
- Persist the key with the original minimal adult request intent and the time it was first dispatched. Reuse it unchanged only within 30 days. If the local intent has expired, mark it expired and show a safe message; do not submit it, silently rotate its key, or automatically create another request. A new key is allowed only after the adult explicitly starts a new action. Once the request reaches a terminal state plus 30 days, delete its request record and key as required by the data-boundary policy. After that purge, replay/status recovery is no longer available (`NOT_FOUND` for a status lookup); the client must not send the expired intent.
- Retry only `NETWORK_UNAVAILABLE`, `RATE_LIMITED` after `retryAfterSeconds`, and `SERVICE_UNAVAILABLE`. If `RATE_LIMITED` has no `retryAfterSeconds`, do not automatically retry; show a safe rate-limit failure and allow an explicit user retry with the same key if it remains within the 30-day period.
- Do not automatically retry `AUTH_REQUIRED`, `EMAIL_NOT_VERIFIED`, `INVALID_INPUT`, `NOT_FOUND`, `IDEMPOTENCY_CONFLICT`, `IDEMPOTENCY_KEY_EXPIRED`, or `UNEXPECTED`. Route the user to sign-in/verification, correct input, or show a safe failure as appropriate.
- If a request cannot reach the server, show an unavailable/pending state and do not claim the server accepted it. If the app retains an idempotency key to resume the attempt, store only the minimal adult request intent, never local household data.

## Stable error contract

Every failure is an `AccountApiError` with a stable code, safe user-facing message, and `retryable` flag. `INVALID_INPUT` may include field-level messages. `RATE_LIMITED` may include `retryAfterSeconds`; an optional correlation ID is for support diagnostics only. Errors must not expose passwords, auth codes, tokens, SQL details, child/device information, or submitted request data.

## Examples

The examples are illustrative; credential placeholders are not real values and must never be logged.

```json
{
  "email": "adult@example.invalid",
  "password": "<provided directly to Supabase Auth>"
}
```

```json
{
  "ok": true,
  "value": {
    "state": "verification_required",
    "email": "adult@example.invalid"
  }
}
```

```json
{
  "documentKey": "privacy_notice",
  "version": "2026-12-v1"
}
```

```json
{
  "ok": true,
  "value": {
    "receiptId": "receipt_opaque_id",
    "documentKey": "privacy_notice",
    "version": "2026-12-v1",
    "acceptedAt": "2026-12-29T08:00:00Z"
  }
}
```

```json
{
  "idempotencyKey": "one-random-key-for-this-action"
}
```

```json
{
  "ok": true,
  "value": {
    "requestId": "request_opaque_id",
    "kind": "deletion",
    "status": "queued",
    "createdAt": "2026-12-29T08:01:00Z",
    "updatedAt": "2026-12-29T08:01:00Z"
  }
}
```

```json
{
  "ok": false,
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "message": "Account service is temporarily unavailable.",
    "retryable": true,
    "retryAfterSeconds": 30
  }
}
```

## Frontend and backend review

See the [Issue #10 freeze record](adult-account-contract-freeze.md) for the reviewed baseline, change process, and parallel implementation handoff.

- **Frontend:** can represent verification-required auth, safe session state, pending/processing/completed/failed privacy requests, expired export links, field validation, and retry guidance without handling provider tokens.
- **Backend:** can implement verified adult ownership, the allowlisted receipt/request fields, RLS, fixed support topics, idempotency, and server-confirmed deletion/export completion.
- This is a single-developer project; the review is internal against the frontend/backend plans. The API shapes are versioned so later changes can be reviewed as a new contract version instead of silently changing v1.

## Validation

- `npx expo lint`
- `npx tsc --noEmit`
- `git diff --check`
