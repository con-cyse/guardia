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

type GuardiaAndroidCapabilitiesNative = {
  hasUsageAccess(): boolean;
  openUsageAccessSettings(): void;
  getVisibleApps(): Promise<VisibleAndroidApp[]>;
};

const nativeModule = requireOptionalNativeModule<GuardiaAndroidCapabilitiesNative>(
  'GuardiaAndroidCapabilities'
);

export const isAvailable = nativeModule !== null;

export function hasUsageAccess(): boolean {
  return nativeModule?.hasUsageAccess() ?? false;
}

export function openUsageAccessSettings(): void {
  nativeModule?.openUsageAccessSettings();
}

export async function getVisibleApps(): Promise<VisibleAndroidApp[]> {
  return (await nativeModule?.getVisibleApps()) ?? [];
}
