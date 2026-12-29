import type {
  AccountApiErrorCode, AccountResult, AdultAccountGatewayV1, AdultSessionView,
  DeletionCompletionStatus, LegalDocumentReceipt, PrivacyRequestKind,
  PrivacyRequestSnapshot, SupportTopic,
} from '../contracts/adult-account.v1';

const start = Date.parse('2026-12-29T10:42:00Z');
const retention = 30 * 24 * 60 * 60 * 1000;
const verifiedEmail = 'adult@example.invalid';
const unverifiedEmail = 'unverified@example.invalid';
const topics: readonly SupportTopic[] = ['account_access', 'email_verification', 'legal_document', 'privacy_request'];
const success = <T>(value: T): AccountResult<T> => ({ ok: true, value });
// The mock only returns plain JSON data. Copy snapshots so callers cannot mutate its state.
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const failure = <T>(code: AccountApiErrorCode, message: string, retryable = false): AccountResult<T> =>
  ({ ok: false, error: { code, message, retryable } });

export function createMockAdultAccount() {
  if (!(typeof __DEV__ !== 'undefined' && __DEV__) && process.env.NODE_ENV !== 'test') {
    throw new Error('The mock account adapter is available only in development and tests.');
  }

  let now = start;
  let online = true;
  let failNext = false;
  let deleted = false;
  let recoveryPending = false;
  let session: AdultSessionView = { state: 'signed_out' };
  const receipts = new Map<string, LegalDocumentReceipt>();
  const requests = new Map<string, { payload: string; value: PrivacyRequestSnapshot }>();
  let nextId = 1;
  const iso = (time = now) => new Date(time).toISOString();
  const emailOf = (email: string) => email.trim().toLowerCase();
  const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const invalid = <T>(message: string) => failure<T>('INVALID_INPUT', message);
  const missing = <T>() => failure<T>('NOT_FOUND', 'The request was not found.');
  function perform<T>(fn: () => AccountResult<T>, authenticated = false): AccountResult<T> {
    if (!online) return failure('NETWORK_UNAVAILABLE', 'Reconnect and try again.', true);
    if (authenticated && session.state !== 'authenticated') {
      return session.state === 'verification_required'
        ? failure('EMAIL_NOT_VERIFIED', 'Verify your email to continue.')
        : failure('AUTH_REQUIRED', 'Sign in to continue.');
    }
    if (failNext) {
      failNext = false;
      return failure('SERVICE_UNAVAILABLE', 'Account service is temporarily unavailable. Try again.', true);
    }
    return copy(fn());
  }

  function createRequest(kind: PrivacyRequestKind, key: string, topic?: SupportTopic) {
    return perform<PrivacyRequestSnapshot>(() => {
      if (!key.trim() || (kind === 'support' && (!topic || !topics.includes(topic)))) {
        return invalid('Provide a request key and a valid topic for support requests.');
      }
      const payload = JSON.stringify([kind, topic]);
      const existing = requests.get(key);
      if (existing) {
        if (now - Date.parse(existing.value.createdAt) >= retention) {
          return failure('IDEMPOTENCY_KEY_EXPIRED', 'This request can no longer be retried.');
        }
        return existing.payload === payload
          ? success(existing.value)
          : failure('IDEMPOTENCY_CONFLICT', 'This key belongs to a different request.');
      }
      const value: PrivacyRequestSnapshot = {
        requestId: `mock-request-${nextId++}`, kind, status: 'queued', createdAt: iso(), updatedAt: iso(),
      };
      requests.set(key, { payload, value });
      return success(value);
    }, true);
  }

  function retained(value: PrivacyRequestSnapshot) {
    return (value.status !== 'completed' && value.status !== 'failed')
      || now - Date.parse(value.updatedAt) < retention;
  }

  const gateway: AdultAccountGatewayV1 = {
    async getSession() { return success(copy(session)); },
    async signUp({ email, password }) {
      return perform(() => {
        const normalized = emailOf(email);
        if (!validEmail(normalized) || password.length < 8) return invalid('Enter a valid email and at least eight password characters.');
        session = { state: 'verification_required', email: normalized };
        return success(session);
      });
    },
    async signIn({ email, password }) {
      return perform(() => {
        const normalized = emailOf(email);
        if (password.length < 8 || (normalized !== unverifiedEmail && normalized !== verifiedEmail) || deleted) {
          return invalid('Check your email and password.');
        }
        session = normalized === unverifiedEmail
          ? { state: 'verification_required', email: normalized }
          : { state: 'authenticated', account: { accountId: 'mock-adult', email: verifiedEmail }, expiresAt: iso(now + 60 * 60 * 1000) };
        return success(session);
      });
    },
    async resendEmailVerification(email) {
      return perform(() => validEmail(emailOf(email)) ? success({ accepted: true }) : invalid('Enter a valid email.'));
    },
    async requestPasswordRecovery({ email }) {
      return perform(() => {
        if (!validEmail(emailOf(email))) return invalid('Enter a valid email.');
        recoveryPending = !deleted && emailOf(email) === verifiedEmail;
        return success({ accepted: true });
      });
    },
    async completePasswordRecovery({ code, newPassword }) {
      return perform(() => {
        if (!recoveryPending || code !== 'demo-recovery' || newPassword.length < 8) return invalid('Check the recovery code and password.');
        recoveryPending = false;
        return success({ passwordUpdated: true });
      });
    },
    async signOut() {
      session = { state: 'signed_out' };
      return success({ signedOut: true, remoteSessionInvalidation: online ? 'confirmed' : 'pending' });
    },
    async acceptLegalDocument({ documentKey, version }) {
      return perform(() => {
        if (documentKey !== 'privacy_notice' || version !== '2026-12-v1') return invalid('Choose a supported document and version.');
        const key = JSON.stringify([documentKey, version]);
        const receipt = receipts.get(key) ?? { receiptId: 'mock-receipt-1', documentKey, version, acceptedAt: iso() };
        receipts.set(key, receipt);
        return success(receipt);
      }, true);
    },
    async listLegalReceipts() { return perform(() => success([...receipts.values()]), true); },
    async createExportRequest({ idempotencyKey }) { return createRequest('export', idempotencyKey); },
    async createDeletionRequest({ idempotencyKey }) { return createRequest('deletion', idempotencyKey); },
    async createSupportRequest({ idempotencyKey, topic }) { return createRequest('support', idempotencyKey, topic); },
    async getPrivacyRequestStatus(requestId) {
      return perform(() => {
        const entry = [...requests.values()].find(({ value }) => value.requestId === requestId && retained(value));
        return entry ? success(entry.value) : missing();
      }, true);
    },
    async listPrivacyRequests() {
      return perform(() => success([...requests.values()].map(({ value }) => value).filter(retained)), true);
    },
    async getDeletionCompletion({ idempotencyKey }) {
      return perform<DeletionCompletionStatus>(() => {
        const value = requests.get(idempotencyKey)?.value;
        if (!value || value.kind !== 'deletion' || !retained(value)) return missing();
        if (value.status === 'completed') return success({ status: 'completed', completedAt: value.completedAt });
        if (value.status === 'failed') return success({ status: 'failed', failureCode: value.failureCode });
        return success({ status: value.status });
      });
    },
  };

  return {
    gateway,
    setOnline(value: boolean) { online = value; },
    failNextRequest() { failNext = true; },
    advanceTime(ms: number) {
      if (!Number.isFinite(ms) || ms < 0) throw new RangeError('Advance the fixture clock by a finite, nonnegative duration.');
      now += ms;
      if (session.state === 'authenticated' && Date.parse(session.expiresAt) <= now) session = { state: 'signed_out' };
    },
    settleRequest(key: string, outcome: 'completed' | 'failed' = 'completed') {
      const entry = requests.get(key);
      if (!entry || (entry.value.status !== 'queued' && entry.value.status !== 'processing')) {
        throw new Error('Select a pending mock request.');
      }
      const { value } = entry;
      const base = { requestId: value.requestId, createdAt: value.createdAt, updatedAt: iso() };
      if (outcome === 'failed') {
        entry.value = { ...base, kind: value.kind, status: 'failed', failureCode: 'PROCESSING_FAILED' };
      } else if (value.kind === 'export') {
        entry.value = { ...base, kind: 'export', status: 'completed', completedAt: iso(),
          download: { url: 'https://example.invalid/mock-export', expiresAt: iso(now + 15 * 60 * 1000) } };
      } else {
        entry.value = { ...base, kind: value.kind, status: 'completed', completedAt: iso() };
        if (value.kind === 'deletion') {
          deleted = true;
          session = { state: 'signed_out' };
          receipts.clear();
        }
      }
    },
  };
}
