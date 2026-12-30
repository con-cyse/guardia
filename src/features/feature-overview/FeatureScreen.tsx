import { Stack } from 'expo-router';

import { Screen } from '@/components/layout/Screen';
import { UiText } from '@/components/ui/primitives';
import { featureAreas, type FeatureArea } from '@/domain/feature-area';

export function createFeatureScreen(area: FeatureArea) {
  const title = featureAreas[area];
  return function FeatureScreen() {
    return <Screen>
      <Stack.Screen options={{ headerShown: true, title }} />
      <UiText variant="title">{title}</UiText>
    </Screen>;
  };
}
