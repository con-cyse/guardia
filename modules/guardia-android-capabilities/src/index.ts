import { requireOptionalNativeModule } from 'expo';

export type VisibleAndroidApp = {
  packageName: string;
  label: string;
  isEssential: boolean;
  essentialReason: string | null;
  isSystemApp: boolean;
  totalTimeInForegroundMs: number;
  lastTimeUsedMs: number;
};

export type ContinuityReport = {
  packageName: string;
  queryStartMs: number;
  queryEndMs: number;
  timezone: string;
  accessGranted: boolean;
  queryAvailable: boolean;
  checkpointMs: number | null;
  checkpointAdvanced: boolean;
  confirmedDurationMs: number;
  confirmedByLocalDateMs: Record<string, number>;
  incompleteFromMs: number | null;
  incompleteToMs: number | null;
  gapReason: string | null;
  clockChanged: boolean;
  rebooted: boolean;
  timezoneChanged: boolean;
  events: { time: number; type: string }[];
};

type GuardiaAndroidCapabilitiesNative = {
  hasUsageAccess(): boolean;
  openUsageAccessSettings(): void;
  getVisibleApps(): Promise<VisibleAndroidApp[]>;
  getContinuityReport(packageName: string): Promise<ContinuityReport>;
  hasGuardianPin?(): boolean;
  setGuardianPin?(currentPin: string | null, pin: string): Promise<void>;
  verifyGuardianPin?(pin: string): Promise<boolean>;
};

const nativeModule = requireOptionalNativeModule<GuardiaAndroidCapabilitiesNative>(
  'GuardiaAndroidCapabilities'
);

export const isAvailable = nativeModule !== null;
export const isGuardianAuthorizationAvailable = nativeModule !== null &&
  typeof nativeModule.hasGuardianPin === 'function' &&
  typeof nativeModule.setGuardianPin === 'function' &&
  typeof nativeModule.verifyGuardianPin === 'function';

export function hasGuardianPin(): boolean {
  return isGuardianAuthorizationAvailable && nativeModule?.hasGuardianPin?.() === true;
}

export async function setGuardianPin(currentPin: string | null, pin: string): Promise<void> {
  if (!nativeModule?.setGuardianPin || !isGuardianAuthorizationAvailable) {
    throw new Error('Secure guardian authorization is unavailable.');
  }
  await nativeModule.setGuardianPin(currentPin, pin);
}

export async function verifyGuardianPin(pin: string): Promise<boolean> {
  return isGuardianAuthorizationAvailable && nativeModule?.verifyGuardianPin
    ? await nativeModule.verifyGuardianPin(pin) : false;
}

export function hasUsageAccess(): boolean {
  return nativeModule?.hasUsageAccess() ?? false;
}

export function openUsageAccessSettings(): void {
  nativeModule?.openUsageAccessSettings();
}

export async function getVisibleApps(): Promise<VisibleAndroidApp[]> {
  return (await nativeModule?.getVisibleApps()) ?? [];
}

export async function getContinuityReport(packageName: string): Promise<ContinuityReport | null> {
  return (await nativeModule?.getContinuityReport(packageName)) ?? null;
}
