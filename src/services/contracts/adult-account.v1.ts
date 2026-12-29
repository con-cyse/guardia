/** Version 1 of the adult account boundary. No child or device-monitoring data belongs here. */
export const ADULT_ACCOUNT_CONTRACT_VERSION = 1 as const;

export type IsoDateTime = string;

export type AccountApiErrorCode =
  | 'AUTH_REQUIRED'
  | 'EMAIL_NOT_VERIFIED'
  | 'INVALID_INPUT'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'IDEMPOTENCY_CONFLICT'
  | 'IDEMPOTENCY_KEY_EXPIRED'
  | 'NETWORK_UNAVAILABLE'
  | 'SERVICE_UNAVAILABLE'
  | 'UNEXPECTED';

export interface AccountApiError {
  code: AccountApiErrorCode;
  /** Safe, user-facing text. Never include tokens, credentials, or submitted private data. */
  message: string;
  retryable: boolean;
  retryAfterSeconds?: number;
  fieldErrors?: Readonly<Record<string, readonly string[]>>;
  correlationId?: string;
}

export type AccountResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: AccountApiError };

export interface AdultAccountSummary {
  accountId: string;
  email: string;
}

/** Safe session view only. Access and refresh tokens stay inside the auth adapter. */
export type AdultSessionView =
  | { state: 'signed_out' }
  | { state: 'verification_required'; email: string }
  | {
      state: 'authenticated';
      account: AdultAccountSummary;
      expiresAt: IsoDateTime;
    };

export interface SignUpInput {
  email: string;
  /** Passed directly to the auth provider; never persist or log this value. */
  password: string;
}

export interface SignInInput {
  email: string;
  /** Passed directly to the auth provider; never persist or log this value. */
  password: string;
}

export type SignUpResult =
  | { state: 'verification_required'; email: string }
  | { state: 'authenticated'; session: Extract<AdultSessionView, { state: 'authenticated' }> };

export interface RequestPasswordRecoveryInput {
  email: string;
}

export interface CompletePasswordRecoveryInput {
  /** One-time callback code, consumed in memory and never logged or persisted. */
  code: string;
  newPassword: string;
}

export interface SignOutResult {
  signedOut: true;
  /** Offline sign-out clears local state immediately and reports server invalidation as pending. */
  remoteSessionInvalidation: 'confirmed' | 'pending';
}

export interface LegalDocumentInput {
  documentKey: string;
  version: string;
}

export interface LegalDocumentReceipt {
  receiptId: string;
  documentKey: string;
  version: string;
  acceptedAt: IsoDateTime;
}

export type PrivacyRequestKind = 'export' | 'deletion' | 'support';

/** Finite account-level topics only; v1 support requests have no free-text body. */
export type SupportTopic =
  | 'account_access'
  | 'email_verification'
  | 'legal_document'
  | 'privacy_request';

export type PrivacyRequestFailureCode =
  | 'REQUEST_REJECTED'
  | 'EXPORT_UNAVAILABLE'
  | 'PROCESSING_FAILED';

/** Minimal deletion status returned through the original idempotency-key capability. */
export type DeletionCompletionStatus =
  | { status: 'queued' | 'processing' }
  | { status: 'completed'; completedAt: IsoDateTime }
  | { status: 'failed'; failureCode: PrivacyRequestFailureCode };

export interface ExpiringExportDownload {
  url: string;
  expiresAt: IsoDateTime;
}

interface PrivacyRequestBase {
  requestId: string;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export type PrivacyRequestSnapshot =
  | (PrivacyRequestBase & {
      kind: PrivacyRequestKind;
      status: 'queued' | 'processing';
    })
  | (PrivacyRequestBase & {
      kind: 'export';
      status: 'completed';
      completedAt: IsoDateTime;
      download: ExpiringExportDownload;
    })
  | (PrivacyRequestBase & {
      kind: 'deletion' | 'support';
      status: 'completed';
      completedAt: IsoDateTime;
    })
  | (PrivacyRequestBase & {
      kind: PrivacyRequestKind;
      status: 'failed';
      failureCode: PrivacyRequestFailureCode;
    });

export interface IdempotentRequestInput {
  /** Generate once per user action and reuse unchanged for at most 30 days. */
  idempotencyKey: string;
}

export interface CreateSupportRequestInput extends IdempotentRequestInput {
  topic: SupportTopic;
}

/** Cloud account contract only. Local profile, PIN, app, budget, and usage operations are excluded. */
export interface AdultAccountGatewayV1 {
  getSession(): Promise<AccountResult<AdultSessionView>>;
  signUp(input: SignUpInput): Promise<AccountResult<SignUpResult>>;
  signIn(
    input: SignInInput,
  ): Promise<
    AccountResult<
      Extract<AdultSessionView, { state: 'verification_required' | 'authenticated' }>
    >
  >;
  resendEmailVerification(email: string): Promise<AccountResult<{ accepted: true }>>;
  requestPasswordRecovery(input: RequestPasswordRecoveryInput): Promise<AccountResult<{ accepted: true }>>;
  completePasswordRecovery(input: CompletePasswordRecoveryInput): Promise<AccountResult<{ passwordUpdated: true }>>;
  signOut(): Promise<AccountResult<SignOutResult>>;

  acceptLegalDocument(input: LegalDocumentInput): Promise<AccountResult<LegalDocumentReceipt>>;
  listLegalReceipts(): Promise<AccountResult<readonly LegalDocumentReceipt[]>>;

  createExportRequest(input: IdempotentRequestInput): Promise<AccountResult<PrivacyRequestSnapshot>>;
  createDeletionRequest(input: IdempotentRequestInput): Promise<AccountResult<PrivacyRequestSnapshot>>;
  /** Completion-only lookup; the original deletion idempotency key authorizes this without a session. */
  getDeletionCompletion(
    input: IdempotentRequestInput,
  ): Promise<AccountResult<DeletionCompletionStatus>>;
  createSupportRequest(input: CreateSupportRequestInput): Promise<AccountResult<PrivacyRequestSnapshot>>;
  getPrivacyRequestStatus(requestId: string): Promise<AccountResult<PrivacyRequestSnapshot>>;
  listPrivacyRequests(): Promise<AccountResult<readonly PrivacyRequestSnapshot[]>>;
}
