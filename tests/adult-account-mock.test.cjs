const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createMockAdultAccount } = require('../src/services/mocks/adult-account.ts');
const { accountFixtures, dashboardFixtures, householdFixtures } = require('../src/features/scenarios/ui-fixtures.ts');

const credentials = { email: 'adult@example.invalid', password: 'demo-password' };
const request = { idempotencyKey: 'demo-request' };
const value = result => {
  assert.equal(result.ok, true, JSON.stringify(result));
  return result.value;
};
const code = result => {
  assert.equal(result.ok, false);
  return result.error.code;
};

test('fixture catalog covers the approved UI states with expected copy', () => {
  assert.deepEqual(Object.keys(dashboardFixtures), [
    'normal', 'warning', 'exhausted', 'incomplete', 'accessInterrupted', 'empty', 'paused', 'override', 'offline',
  ]);
  assert.deepEqual(Object.keys(householdFixtures), ['onboarding', 'childMode', 'guardianGate', 'lockout', 'recovery']);
  assert.deepEqual(Object.keys(accountFixtures), ['pending', 'retryableFailure', 'completed']);
  for (const fixture of Object.values({ ...dashboardFixtures, ...householdFixtures, ...accountFixtures })) {
    assert.ok(fixture.copy.trim());
  }
  assert.equal(Object.hasOwn(dashboardFixtures.incomplete, 'used'), false);
});

test('auth, verification, recovery and legal receipts use local fixtures', async () => {
  const { gateway } = createMockAdultAccount();
  assert.equal(value(await gateway.getSession()).state, 'signed_out');
  assert.equal(code(await gateway.signUp({ email: 'invalid', password: 'x' })), 'INVALID_INPUT');
  assert.equal(value(await gateway.signUp({ ...credentials, email: 'unverified@example.invalid' })).state, 'verification_required');
  assert.equal(code(await gateway.listLegalReceipts()), 'EMAIL_NOT_VERIFIED');
  assert.equal(value(await gateway.resendEmailVerification(credentials.email)).accepted, true);
  assert.equal(value(await gateway.requestPasswordRecovery({ email: credentials.email })).accepted, true);
  const recovery = { code: 'demo-recovery', newPassword: 'replacement-demo' };
  assert.equal(value(await gateway.completePasswordRecovery(recovery)).passwordUpdated, true);
  assert.equal(code(await gateway.completePasswordRecovery(recovery)), 'INVALID_INPUT');
  assert.equal(value(await gateway.signIn(credentials)).state, 'authenticated');
  const document = { documentKey: 'privacy_notice', version: '2026-12-v1' };
  const receipt = value(await gateway.acceptLegalDocument(document));
  assert.deepEqual(value(await gateway.acceptLegalDocument(document)), receipt);
  assert.deepEqual(value(await gateway.listLegalReceipts()), [receipt]);
});

test('offline and retryable failure recover without duplicate privacy requests', async () => {
  const mock = createMockAdultAccount();
  const { gateway } = mock;
  value(await gateway.signIn(credentials));
  mock.setOnline(false);
  assert.equal(code(await gateway.createExportRequest(request)), 'NETWORK_UNAVAILABLE');
  mock.setOnline(true);
  mock.failNextRequest();
  assert.equal(code(await gateway.createExportRequest(request)), accountFixtures.retryableFailure.code);
  const queued = value(await gateway.createExportRequest(request));
  assert.equal(queued.status, accountFixtures.pending.status);
  assert.deepEqual(value(await gateway.createExportRequest(request)), queued);
  assert.equal(code(await gateway.createDeletionRequest(request)), 'IDEMPOTENCY_CONFLICT');
  assert.equal(value(await gateway.listPrivacyRequests()).length, 1);
  mock.settleRequest(request.idempotencyKey);
  assert.equal(value(await gateway.getPrivacyRequestStatus(queued.requestId)).status, accountFixtures.completed.status);
  const support = { idempotencyKey: 'demo-support', topic: 'account_access' };
  value(await gateway.createSupportRequest(support));
  assert.equal(code(await gateway.createSupportRequest({ ...support, topic: 'privacy_request' })), 'IDEMPOTENCY_CONFLICT');
  mock.settleRequest(support.idempotencyKey, 'failed');
  assert.equal(value(await gateway.createSupportRequest(support)).status, 'failed');
  mock.setOnline(false);
  assert.equal(value(await gateway.signOut()).remoteSessionInvalidation, 'pending');
});

test('deletion completion is available by its key after session invalidation and expires', async () => {
  const mock = createMockAdultAccount();
  const { gateway } = mock;
  value(await gateway.signIn(credentials));
  const queued = value(await gateway.createDeletionRequest(request));
  assert.equal(value(await gateway.getDeletionCompletion(request)).status, 'queued');
  mock.settleRequest(request.idempotencyKey);
  assert.equal(value(await gateway.getSession()).state, 'signed_out');
  assert.equal(code(await gateway.getPrivacyRequestStatus(queued.requestId)), 'AUTH_REQUIRED');
  assert.equal(value(await gateway.getDeletionCompletion(request)).status, 'completed');
  assert.equal(code(await gateway.getDeletionCompletion({ idempotencyKey: 'unknown' })), 'NOT_FOUND');
  mock.advanceTime(30 * 24 * 60 * 60 * 1000);
  assert.equal(code(await gateway.getDeletionCompletion(request)), 'NOT_FOUND');
});

test('replay expires at 30 days without creating a duplicate request', async () => {
  const mock = createMockAdultAccount();
  const { gateway } = mock;
  const replayWindow = 30 * 24 * 60 * 60 * 1000;
  value(await gateway.signIn(credentials));
  const queued = value(await gateway.createExportRequest(request));
  mock.advanceTime(replayWindow - 1);
  value(await gateway.signIn(credentials));
  assert.deepEqual(value(await gateway.createExportRequest(request)), queued);
  mock.advanceTime(1);
  assert.equal(code(await gateway.createExportRequest(request)), 'IDEMPOTENCY_KEY_EXPIRED');
  assert.deepEqual(value(await gateway.listPrivacyRequests()), [queued]);
});

test('failed deletion remains distinguishable from pending and completed', async () => {
  const mock = createMockAdultAccount();
  const { gateway } = mock;
  value(await gateway.signIn(credentials));
  value(await gateway.createDeletionRequest(request));
  mock.settleRequest(request.idempotencyKey, 'failed');
  assert.deepEqual(value(await gateway.getDeletionCompletion(request)), {
    status: 'failed',
    failureCode: 'PROCESSING_FAILED',
  });
  assert.equal(value(await gateway.getSession()).state, 'authenticated');
});

test('production configuration rejects the mock adapter', () => {
  const previous = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'production';
    assert.throws(createMockAdultAccount, /only in development and tests/);
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});
