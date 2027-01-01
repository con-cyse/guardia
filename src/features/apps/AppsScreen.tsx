import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { Banner, Button, Card, Dialog, Field, UiText } from '@/components/ui/primitives';
import { spacing, touchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getVisibleApps, isAvailable, type VisibleAndroidApp } from '../../../modules/guardia-android-capabilities/src';
import { useAppBudget } from './AppBudgetContext';
import { useGuardianPin } from '@/features/guardian/GuardianPinContext';

function validBudget(value: string) {
  return /^\d{1,4}$/.test(value) && Number(value) <= 1440;
}

export default function AppsScreen() {
  const colors = useTheme();
  const saved = useAppBudget();
  const guardian = useGuardianPin();
  const [apps, setApps] = useState<VisibleAndroidApp[]>([]);
  const [selection, setSelection] = useState(saved.selectedPackages);
  const [budget, setBudget] = useState(String(saved.dailyMinutes));
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(Platform.OS === 'android' && isAvailable);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [authorize, setAuthorize] = useState(false);
  const [pin, setPin] = useState('');
  const [authorizing, setAuthorizing] = useState(false);
  const saveRef = useRef<React.ComponentRef<typeof View>>(null);
  const budgetValid = validBudget(budget);
  const essentialPackages = useMemo(() => new Set(apps.filter((app) => app.isEssential).map((app) => app.packageName)), [apps]);
  const safeSelection = selection.filter((packageName) => !essentialPackages.has(packageName));
  const changed = Number(budget) !== saved.dailyMinutes || selection.length !== saved.selectedPackages.length
    || selection.some((packageName) => !saved.selectedPackages.includes(packageName));
  const filteredApps = useMemo(() => apps.filter((app) =>
    `${app.label} ${app.packageName}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())), [apps, search]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !isAvailable) return;
    getVisibleApps().then(setApps).catch((cause: unknown) => {
      setError(cause instanceof Error ? cause.message : 'Could not read apps on this device.');
    }).finally(() => setLoading(false));
  }, []);

  function toggle(packageName: string) {
    setMessage('');
    setSelection((current) => current.includes(packageName)
      ? current.filter((item) => item !== packageName) : [...current, packageName]);
  }

  async function authorizeSave() {
    setAuthorizing(true);
    try {
      if (!(await guardian.verify(pin))) {
        setMessage('PIN incorrect or temporarily locked. No changes were saved.');
        return;
      }
      saved.save({ selectedPackages: safeSelection, dailyMinutes: Number(budget) });
      setMessage('Changes saved. Recorded usage was left unchanged.');
      setPin(''); setAuthorize(false);
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : 'Unknown native error';
      setMessage(__DEV__ ? `Secure authorization failed: ${detail}. No changes were saved.` : 'Secure authorization failed. No changes were saved.');
    } finally { setAuthorizing(false); }
  }

  return <Screen>
    <UiText variant="display">Apps & daily budget</UiText>
    <UiText muted>Choose which apps share one daily budget. Essential apps always remain available.</UiText>
    <Card title="Apps on this phone">
      <Field label="Find an app" value={search} onChangeText={setSearch} placeholder="Search by app or package name"
        autoCapitalize="none" autoCorrect={false} accessibilityHint="Filters the apps available on this device." />
      <UiText variant="caption" muted>{safeSelection.length} selected for the shared budget</UiText>
      {loading ? <ActivityIndicator accessibilityLabel="Loading apps" color={colors.primary} /> : null}
      {error ? <Banner message={error} tone="danger" /> : null}
      {Platform.OS !== 'android' || !isAvailable ? <UiText muted>App discovery requires the Android development build.</UiText> : null}
      {!loading && apps.length === 0 && !error && Platform.OS === 'android' && isAvailable
        ? <UiText muted>No launcher-visible apps were found.</UiText> : null}
      {filteredApps.map((app) => {
        const checked = !app.isEssential && selection.includes(app.packageName);
        return <Pressable key={app.packageName} accessibilityRole="checkbox"
          accessibilityLabel={`${app.label}${app.isEssential ? `, essential: ${app.essentialReason}` : ''}`}
          accessibilityState={{ checked, disabled: app.isEssential }} disabled={app.isEssential}
          onPress={() => toggle(app.packageName)} style={({ pressed }) => [styles.appRow,
            { backgroundColor: checked ? colors.primarySoft : colors.surface, borderColor: checked ? colors.primary : colors.border,
              opacity: pressed ? 0.75 : 1 }] }>
          <View style={styles.appInfo}>
            <UiText variant="label">{app.label}</UiText>
            <UiText variant="caption" muted>{app.isEssential ? `Essential · ${app.essentialReason}` : app.packageName}</UiText>
            <UiText variant="caption" muted>{Math.round(app.totalTimeInForegroundMs / 60_000)} min used today</UiText>
          </View>
          <Text style={[styles.check, { color: app.isEssential ? colors.muted : checked ? colors.primary : colors.text }]}>
            {app.isEssential ? 'Always available' : checked ? 'Selected' : 'Select'}
          </Text>
        </Pressable>;
      })}
      {!loading && apps.length > 0 && filteredApps.length === 0 ? <UiText muted>No apps match “{search}”.</UiText> : null}
    </Card>

    <Card title="One shared daily budget">
      <Field label="Daily budget in minutes" value={budget} onChangeText={(value) => { setBudget(value); setMessage(''); }}
        keyboardType="number-pad" inputMode="numeric" maxLength={4} accessibilityHint="Enter a whole number from 0 through 1440."
        error={budgetValid ? undefined : 'Enter a whole number from 0 to 1440.'} />
      <UiText variant="caption" muted>0–1440 minutes. Zero means no time is allowed for selected apps today. Essential apps stay available.</UiText>
      <UiText variant="caption" muted>Changing the app selection or budget does not reset today’s recorded usage.</UiText>
      <Button label="Review and save" onPress={() => { setMessage(''); setAuthorize(true); }} disabled={!budgetValid || !changed} controlRef={saveRef} />
      {message ? <Banner message={message} tone={message.startsWith('Changes saved.') ? 'success' : 'danger'} /> : null}
    </Card>

    <Dialog visible={authorize} title="Guardian authorization required" onClose={() => setAuthorize(false)} returnFocusRef={saveRef}>
      <UiText>Review: {safeSelection.length} apps · {Number(budget)} minutes per day.</UiText>
      <UiText variant="caption" muted>Saved usage will remain unchanged.</UiText>
      {!guardian.available ? <Banner message="Secure guardian authorization is unavailable in this build. No changes were saved." tone="warning" /> : !guardian.configured ? <>
        <Banner message="Set a guardian PIN before saving protected changes." tone="warning" />
        <Button label="Set guardian PIN" onPress={() => { setAuthorize(false); router.push('/guardian'); }} />
      </> : <>
        <Field label="Guardian PIN" value={pin} onChangeText={setPin} keyboardType="number-pad" secureTextEntry maxLength={12} />
        {message ? <Banner message={message} tone="danger" /> : null}
        <Button label={authorizing ? 'Checking…' : 'Authorize and save'} onPress={authorizeSave} disabled={authorizing || pin.length < 6} />
      </>}
    </Dialog>
  </Screen>;
}

const styles = StyleSheet.create({
  appRow: { alignItems: 'center', borderRadius: 12, borderWidth: 1, flexDirection: 'row', gap: spacing.md,
    minHeight: touchTarget, padding: spacing.md },
  appInfo: { flex: 1, gap: spacing.xs, minWidth: 0 },
  check: { fontSize: 12, fontWeight: '700', maxWidth: 90, textAlign: 'right' },
});
