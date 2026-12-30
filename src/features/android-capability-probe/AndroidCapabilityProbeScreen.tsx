import { brand, manufacturer, modelName, osVersion } from 'expo-device';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NotificationAssessmentCard } from '../notifications/NotificationAssessmentCard';
import {
  getContinuityReport,
  getVisibleApps,
  hasUsageAccess,
  isAvailable,
  openUsageAccessSettings,
  type ContinuityReport,
  type VisibleAndroidApp,
} from '../../../modules/guardia-android-capabilities/src';
import { useTheme } from '@/hooks/use-theme';

export function AndroidCapabilityProbeScreen() {
  const theme = useTheme();
  const [accessGranted, setAccessGranted] = useState(false);
  const [apps, setApps] = useState<VisibleAndroidApp[]>([]);
  const [selectedPackages, setSelectedPackages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [continuityPackage, setContinuityPackage] = useState<string | null>(null);
  const [lastContinuityReport, setContinuityReport] = useState<ContinuityReport | null>(null);
  const continuityReport = lastContinuityReport?.packageName === continuityPackage ? lastContinuityReport : null;

  const refresh = useCallback(async () => {
    if (Platform.OS !== 'android' || !isAvailable) return;
    setLoading(true);
    setError(null);
    try {
      const granted = hasUsageAccess();
      setAccessGranted(granted);
      const refreshedApps = await getVisibleApps();
      const selectablePackages = new Set(
        refreshedApps.filter((app) => !app.isEssential).map((app) => app.packageName),
      );
      setApps(refreshedApps);
      setSelectedPackages((current) => current.filter((packageName) => selectablePackages.has(packageName)));
      if (continuityPackage) setContinuityReport(await getContinuityReport(continuityPackage));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not read Android capability data.');
    } finally {
      setLoading(false);
    }
  }, [continuityPackage]);

  useEffect(() => {
    const initialCheck = setTimeout(() => void refresh(), 0);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => {
      clearTimeout(initialCheck);
      subscription.remove();
    };
  }, [refresh]);

  const colors = {
    background: theme.background,
    text: theme.text,
    card: theme.surface,
    muted: theme.muted,
    line: theme.border,
    accent: theme.primary,
    onAccent: theme.onPrimary,
    success: theme.success,
    warning: theme.warning,
  };

  const renderApp = ({ item }: { item: VisibleAndroidApp }) => {
    const selected = selectedPackages.includes(item.packageName);
    return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${item.label}${item.isEssential ? `, essential: ${item.essentialReason}` : ''}`}
      accessibilityState={{ checked: selected, disabled: item.isEssential }}
      disabled={item.isEssential}
      onPress={() => {
        if (!selected && item.packageName !== continuityPackage) {
          setContinuityReport(null);
          setContinuityPackage(item.packageName);
        }
        setSelectedPackages((current) => selected
          ? current.filter((packageName) => packageName !== item.packageName)
          : [...current, item.packageName]);
      }}
      style={[styles.appRow, { borderBottomColor: colors.line }]}
    >
      <View style={styles.appText}>
        <Text style={[styles.appName, { color: colors.text }]} numberOfLines={1}>
          {item.label}
        </Text>
        <Text style={[styles.packageName, { color: colors.muted }]} numberOfLines={1}>
          {item.packageName}
        </Text>
      </View>

      <View style={styles.appMeta}>
          <Text style={[styles.usage, { color: colors.text }]}>
            {accessGranted ? `${Math.round(item.totalTimeInForegroundMs / 60_000)} min today` : 'Usage access required'}
        </Text>
        {item.isEssential ? (
          <Text style={[styles.essential, { color: colors.accent }]}>
            Essential · {item.essentialReason} · locked
          </Text>
        ) : (
          <Text style={[styles.essential, { color: selected ? colors.accent : colors.muted }]}>
            {selected ? 'Selected for restriction test' : item.isSystemApp ? 'Tap to select · system app' : 'Tap to select'}
          </Text>
        )}
      </View>
    </Pressable>
  )};

  const header = (
    <View style={styles.content}>
      <Text style={[styles.eyebrow, { color: colors.accent }]}>ANDROID CAPABILITY SPIKE</Text>
      <Text style={[styles.title, { color: colors.text }]}>Device checks</Text>
      <Text style={[styles.description, { color: colors.muted }]}>
        This diagnostic screen reads Android usage access and launcher-visible apps on this device.
      </Text>

      <NotificationAssessmentCard
        cardColor={colors.card}
        textColor={colors.text}
        mutedColor={colors.muted}
        lineColor={colors.line}
        accentColor={colors.accent}
        onAccentColor={colors.onAccent}
        successColor={colors.success}
        warningColor={colors.warning}
      />

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Test device</Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          {manufacturer ?? brand ?? 'Unknown manufacturer'} {modelName ?? 'Unknown model'}
        </Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          Android {osVersion ?? 'unknown'} · API {String(Platform.Version)}
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Usage access</Text>
        <Text style={[styles.body, { color: accessGranted ? colors.success : colors.warning }]}>
          {isAvailable
            ? accessGranted
              ? 'Granted'
              : 'Not granted'
            : 'Unavailable in this build'}
        </Text>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open Android usage access settings"
            disabled={!isAvailable}
            onPress={openUsageAccessSettings}
            style={[styles.button, { backgroundColor: colors.accent, opacity: isAvailable ? 1 : 0.55 }]}
          >
            <Text style={[styles.buttonText, { color: colors.onAccent }]}>Open Usage Access settings</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh device capability checks"
            onPress={() => void refresh()}
            style={[styles.button, styles.secondaryButton, { borderColor: colors.accent }]}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.accent }]}>Refresh checks</Text>
          </Pressable>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>What this list means</Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          Android package visibility is limited to apps with a launcher icon. This probe does not request
          QUERY_ALL_PACKAGES. Apps tagged Essential must stay unavailable for restriction selection.
        </Text>
        <Text style={[styles.body, { color: colors.muted, marginTop: 8 }]}>
          Usage totals are Android’s aggregated data for today, not a live foreground monitor. Compare
          them with Android Digital Wellbeing after screen-on, app-switching, and screen-off trials.
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Device test steps</Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          1. Refresh while Usage Access is off, grant it in Settings, return here, and confirm the status changes.
        </Text>
        <Text style={[styles.body, { color: colors.muted, marginTop: 6 }]}>
          2. Revoke access in Settings, return, and confirm the status changes back to Not granted.
        </Text>
        <Text style={[styles.body, { color: colors.muted, marginTop: 6 }]}>
          3. Note the readings, use one visible app with the screen on, switch apps, lock the screen, then refresh and compare with Digital Wellbeing.
        </Text>
        <Text style={[styles.body, { color: colors.muted, marginTop: 6 }]}>
          4. Confirm essential rows stay locked and cannot be selected. Record any missing apps or device-specific differences.
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Monitoring continuity</Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          Choose a test app below, then refresh after an interruption. The report queries Android usage events and saves a local checkpoint for that app.
        </Text>
        {continuityPackage ? (
          <>
            <Text style={[styles.body, { color: colors.text, marginTop: 8 }]}>Selected package: {continuityPackage}</Text>
            <Text style={[styles.body, { color: colors.muted, marginTop: 4 }]}>Timezone: {continuityReport?.timezone ?? 'Loading'}</Text>
            <Text style={[styles.body, { color: colors.muted, marginTop: 4 }]}>Query window: {continuityReport ? `${new Date(continuityReport.queryStartMs).toLocaleString()} to ${new Date(continuityReport.queryEndMs).toLocaleString()}` : 'Loading'}</Text>
            <Text style={[styles.body, { color: colors.text, marginTop: 4 }]}>Confirmed foreground: {continuityReport ? `${Math.round(continuityReport.confirmedDurationMs / 1000)} sec` : 'Loading'}</Text>
            {Object.entries(continuityReport?.confirmedByLocalDateMs ?? {}).map(([date, duration]) => (
              <Text key={date} style={[styles.body, { color: colors.muted, marginTop: 3 }]}>
                {date}: {Math.round(duration / 1000)} sec confirmed
              </Text>
            ))}
            <Text style={[styles.body, { color: continuityReport?.gapReason ? colors.warning : colors.accent, marginTop: 4 }]}>Coverage: {continuityReport?.gapReason ?? (continuityReport?.checkpointAdvanced ? 'No detected gap in this query window' : 'Waiting for a query')}</Text>
            <Text style={[styles.body, { color: colors.muted, marginTop: 4 }]}>Last reliable checkpoint: {continuityReport?.checkpointMs ? new Date(continuityReport.checkpointMs).toLocaleString() : 'None recorded'}</Text>
            <Text style={[styles.body, { color: continuityReport?.incompleteFromMs ? colors.warning : colors.accent, marginTop: 4 }]}>Incomplete interval: {continuityReport?.incompleteFromMs ? `${new Date(continuityReport.incompleteFromMs).toLocaleString()} to ${continuityReport.incompleteToMs ? new Date(continuityReport.incompleteToMs).toLocaleString() : 'now'}` : 'None detected'}</Text>
            <Text style={[styles.body, { color: colors.muted, marginTop: 4 }]}>Events returned: {continuityReport?.events.length ?? 0}</Text>
            {continuityReport?.events.slice(-8).map((event, index) => (
              <Text key={`${event.time}-${event.type}-${index}`} style={[styles.body, { color: colors.muted, marginTop: 3 }]}>
                {new Date(event.time).toLocaleTimeString()} · {event.type}
              </Text>
            ))}
          </>
        ) : <Text style={[styles.body, { color: colors.muted, marginTop: 8 }]}>Select a nonessential app below to start its continuity report.</Text>}
      </View>

      <View style={styles.sectionHeading}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>
          Visible apps ({apps.length}) · {selectedPackages.length} selected
        </Text>
        {loading ? <ActivityIndicator color={colors.accent} /> : null}
      </View>
      {error ? <Text style={[styles.error, { color: colors.warning }]}>{error}</Text> : null}
      {Platform.OS !== 'android' ? (
        <Text style={[styles.body, { color: colors.muted }]}>These checks require Android.</Text>
      ) : !isAvailable ? (
        <Text style={[styles.body, { color: colors.muted }]}>Install an Android development build to run the probe.</Text>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <FlatList
        data={apps}
        keyExtractor={(item) => item.packageName}
        renderItem={renderApp}
        ListHeaderComponent={header}
        contentContainerStyle={styles.listContent}
        refreshing={loading}
        onRefresh={() => void refresh()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  listContent: { paddingBottom: 28 },
  content: { paddingHorizontal: 20, paddingTop: 20 },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  title: { fontSize: 30, fontWeight: '700', marginTop: 8 },
  description: { fontSize: 15, lineHeight: 22, marginTop: 8, marginBottom: 18 },
  card: { borderRadius: 16, padding: 16, marginBottom: 12 },
  cardTitle: { fontSize: 17, fontWeight: '700', marginBottom: 6 },
  body: { fontSize: 14, lineHeight: 20 },
  actions: { gap: 10, marginTop: 14 },
  button: { alignItems: 'center', borderRadius: 10, justifyContent: 'center', minHeight: 48, paddingHorizontal: 14 },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  secondaryButton: { backgroundColor: 'transparent', borderWidth: 1 },
  secondaryButtonText: { fontSize: 15, fontWeight: '700' },
  sectionHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, marginBottom: 6 },
  error: { fontSize: 14, marginBottom: 8 },
  appRow: { borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingVertical: 12 },
  appText: { flex: 1, minWidth: 0 },
  appName: { fontSize: 15, fontWeight: '600' },
  packageName: { fontSize: 11, marginTop: 3 },
  appMeta: { alignItems: 'flex-end', maxWidth: '52%' },
  usage: { fontSize: 12 },
  essential: { fontSize: 11, marginTop: 4, textAlign: 'right' },
});
