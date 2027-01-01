import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { hasGuardianPin, isGuardianAuthorizationAvailable, setGuardianPin, verifyGuardianPin } from '../../../modules/guardia-android-capabilities/src';

type GuardianPin = { available: boolean; configured: boolean; refresh: () => void; setPin: (currentPin: string | null, pin: string) => Promise<void>; verify: (pin: string) => Promise<boolean> };
const Context = createContext<GuardianPin | null>(null);

export function GuardianPinProvider({ children }: { children: ReactNode }) {
  const [configured, setConfigured] = useState(() => isGuardianAuthorizationAvailable && hasGuardianPin());
  const refresh = useCallback(() => setConfigured(isGuardianAuthorizationAvailable && hasGuardianPin()), []);
  const value = useMemo(() => ({ available: isGuardianAuthorizationAvailable, configured, refresh,
    setPin: async (currentPin: string | null, pin: string) => { await setGuardianPin(currentPin, pin); refresh(); }, verify: verifyGuardianPin }), [configured, refresh]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useGuardianPin() {
  const value = useContext(Context);
  if (!value) throw new Error('useGuardianPin must be used inside GuardianPinProvider.');
  return value;
}
