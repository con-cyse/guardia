/** Synthetic inputs and expected copy for the frontend and QA scenario catalog. */
export const fixtureTime = '2026-12-29T10:42:00Z';

export const dashboardFixtures = {
  normal: { used: 42, budget: 120, lastReliableAt: fixtureTime, copy: '78 minutes remaining' },
  warning: { used: 96, budget: 120, lastReliableAt: fixtureTime, copy: '24 minutes remaining' },
  exhausted: { used: 120, budget: 120, lastReliableAt: fixtureTime, copy: 'Time for a break' },
  incomplete: { confirmedUsed: 42, budget: 120, lastReliableAt: '2026-12-29T10:35:00Z', copy: 'Some usage could not be verified.' },
  accessInterrupted: { permission: 'revoked', confirmedUsed: 42, budget: 120, lastReliableAt: '2026-12-29T10:35:00Z', copy: 'Review Android access to resume monitoring.' },
  empty: { selectedApps: [], copy: 'Choose apps to start tracking.' },
  paused: { paused: true, confirmedUsed: 42, budget: 120, lastReliableAt: '2026-12-29T10:35:00Z', copy: 'Monitoring is paused.' },
  override: { expiresAt: '2026-12-30T00:00:00Z', used: 42, budget: 120, lastReliableAt: fixtureTime, copy: 'Selected apps are allowed until midnight.' },
  offline: { online: false, used: 42, budget: 120, lastReliableAt: fixtureTime, copy: 'You’re offline. Local monitoring can continue.' },
} as const;
export type DashboardFixtureName = keyof typeof dashboardFixtures;

export const householdFixtures = {
  onboarding: { step: 'monitoring_consent', monitoringEnabled: false, copy: 'Choose whether to enable monitoring.' },
  childMode: { alias: 'Demo child', guardianActionsVisible: false, copy: 'Your time today' },
  guardianGate: { authorized: false, copy: 'Enter the guardian PIN.' },
  lockout: { attempts: 5, unlockAt: '2026-12-29T10:47:00Z', copy: 'Try again in 5 minutes.' },
  recovery: { requiresVerifiedAdult: true, requiresExplicitReset: true, copy: 'Verify your adult account to reset the guardian PIN.' },
} as const;

export const accountFixtures = {
  pending: { status: 'queued', copy: 'Your request is pending.' },
  retryableFailure: { code: 'SERVICE_UNAVAILABLE', retryable: true, copy: 'Account service is temporarily unavailable. Try again.' },
  completed: { status: 'completed', copy: 'The server confirmed your request is complete.' },
} as const;
