# Adult account contract v1 freeze

Repository Issue #10 closes the contract and mock milestone. The reviewed baseline is [contract v1](../src/services/contracts/adult-account.v1.ts), its [behavior and examples](adult-account-api-contract.md), the [data boundary](adult-cloud-local-data-boundary.md), the [UI fixture catalog](../src/features/scenarios/ui-fixtures.ts), and the [local account adapter](../src/services/mocks/adult-account.ts).

## Frontend and backend review

| Perspective | Review outcome |
| --- | --- |
| Frontend | Screens can depend on the typed gateway for session and verification states, receipts, and privacy requests. The fixtures specify expected copy for local monitoring, onboarding, guardian, and privacy states. The development and test adapter exercises offline errors, retryable failures, and terminal privacy results without a hosted account service. |
| Backend | The v1 specification defines adult ownership, authentication, idempotency, retention, and deletion completion recovery. The provider implementation must enforce those rules and map errors to the documented result types. The mock exercises consumer behavior and is separate from provider authorization and retention verification. |
| Data boundary | Reviewed the gateway inputs and implementation. There is no cloud transport in the mock. Gateway inputs and results cover adult account data, legal receipts, and privacy requests. Child aliases, guardian PINs, app inventory, budgets, monitoring consent, and usage stay in the local UI and device lane. |

This is a repository review from both implementation perspectives in a single developer project. The hosted provider and device integration will need their own verification when implemented.

## Version and change process

- Freeze `ADULT_ACCOUNT_CONTRACT_VERSION = 1` as the shared baseline. Keep the TypeScript types, behavior document, fixtures, and local adapter aligned.
- For a change, open a linked issue or PR describing the affected frontend and backend consumers, compatibility impact, and any privacy or retention impact. Update the contract, examples, and relevant verification together and review from both perspectives before merging.
- Put incompatible changes to fields, states, error semantics, authorization, or lifecycle guarantees in a new version. Document how consumers move versions before retiring v1. Review any proposed expansion of the cloud data boundary explicitly.

## Parallel implementation

Frontend work can start against the v1 gateway and deterministic fixtures. Backend work can start independently against the same contract and the adult data allowlist. At integration, verify the hosted adapter against the contract and confirm ownership, retention, deletion recovery, and the actual outbound payloads before release.

## Local verification

- `npm run lint`
- `npm run typecheck`
- `git diff --check`
- In PowerShell with Node.js 22.18 or newer, run `$env:NODE_ENV = 'test'; node --test tests/adult-account-mock.test.cjs`.
