import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';

import { Screen } from '@/components/layout/Screen';
import { Badge, Banner, Button, Card, type ControlRef, Dialog, Field, SettingRow, UiText } from '@/components/ui/primitives';
import { featureAreas, type FeatureArea } from '@/domain/feature-area';
import { useAppearance, type ThemePreference } from '@/hooks/use-theme';

const areas = ['today', 'apps', 'profiles', 'onboarding', 'guardian', 'access', 'privacy', 'break', 'help'] as const satisfies readonly FeatureArea[];
const preferences = [
  { value: 'system', label: 'Use system appearance' },
  { value: 'light', label: 'Light appearance' },
  { value: 'dark', label: 'Dark appearance' },
] as const satisfies readonly { value: ThemePreference; label: string }[];

function PrimitivePreview() {
  const { preference, setPreference } = useAppearance();
  const opener = useRef<ControlRef>(null);
  const [visible, setVisible] = useState(false);
  const [value, setValue] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const error = submitted && !value.trim() ? 'Enter a display name.' : undefined;

  return <>
    <Card title="Appearance">
      {preferences.map(({ value, label }) => <Button key={value} label={label}
        variant="secondary" selected={preference === value} onPress={() => setPreference(value)} />)}
    </Card>
    <Card title="Control preview">
      <Badge label="Local preview" tone="info" />
      <Field label="Display name" description="Use a fictional name." value={value}
        onChangeText={(next) => { setValue(next); setSubmitted(false); }} error={error} />
      <Button label="Check display name" onPress={() => setSubmitted(true)} />
      {submitted && !error ? <Banner message="Display name is ready." tone="success" /> : null}
      <Button label="Open dialog" controlRef={opener} variant="secondary" onPress={() => setVisible(true)} />
    </Card>
    <Dialog title="Preview dialog" visible={visible} onClose={() => setVisible(false)} returnFocusRef={opener}>
      <UiText>Close the dialog to return to the control that opened it.</UiText>
      <Field label="Preview input" />
    </Dialog>
  </>;
}

export function FoundationScreen() {
  const router = useRouter();
  return <Screen>
    <UiText variant="display">Guardia</UiText>
    <Card title="Your space">
      {areas.map((area) => <SettingRow key={area} label={featureAreas[area]} onPress={() => router.push(`./${area}`)} />)}
    </Card>
    {__DEV__ ? <>
      <PrimitivePreview />
      <SettingRow label="Android capability probe" onPress={() => router.push('./android-probe')} />
    </> : null}
  </Screen>;
}
