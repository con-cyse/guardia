import { Stack } from 'expo-router';

import { AndroidCapabilityProbeScreen } from '@/features/android-capability-probe/AndroidCapabilityProbeScreen';

export default function AndroidProbeRoute() {
  if (!__DEV__) return null;
  return <>
    <Stack.Screen options={{ headerShown: true, title: 'Android capability probe' }} />
    <AndroidCapabilityProbeScreen />
  </>;
}
