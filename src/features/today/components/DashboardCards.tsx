import { Pressable, StyleSheet, View } from 'react-native';

import { Card, ProgressBar, UiText } from '@/components/ui/primitives';
import { spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { DashboardFixtureName } from '@/features/scenarios/ui-fixtures';

export function BudgetCard({ used, usedLabel, budget, remaining, progressText, resetAt }: {
  used: number; usedLabel: string; budget: number; remaining: string; progressText: string; resetAt: string;
}) {
  return <Card title="Daily budget">
    <View style={styles.stats}>
      <View><UiText variant="caption" muted>{usedLabel}</UiText><UiText variant="title">{used} min</UiText></View>
      <View><UiText variant="caption" muted>Remaining</UiText><UiText variant="title">{remaining}</UiText></View>
    </View>
    <ProgressBar label="Daily screen-time budget" value={used} maximum={budget} valueText={progressText} />
    <UiText variant="caption" muted>Resets at {resetAt} · device time</UiText>
  </Card>;
}

export function UsageBreakdownCard({ items, confirmed }: {
  items: { label: string; minutes: number | null }[]; confirmed: boolean;
}) {
  const colors = useTheme();
  return <Card title="Selected apps">
    <UiText variant="caption" muted>{confirmed ? 'Confirmed usage by app' : 'Usage by app'}</UiText>
    {items.map(({ label, minutes }) => <View key={label} style={[styles.row, { borderBottomColor: colors.border }]}>
      <UiText variant="label">{label}</UiText>
      <UiText>{minutes === null ? (confirmed ? 'Unverified' : '—') : `${minutes} min${confirmed ? ' confirmed' : ''}`}</UiText>
    </View>)}
  </Card>;
}

const fixtureLabels: Record<DashboardFixtureName, string> = {
  normal: 'Normal', warning: 'Warning', exhausted: 'Reached', incomplete: 'Incomplete',
  accessInterrupted: 'Access off', empty: 'No apps', paused: 'Paused', override: 'Override', offline: 'Offline',
};

export function DashboardFixturePicker({ value, onChange }: {
  value: DashboardFixtureName; onChange: (value: DashboardFixtureName) => void;
}) {
  const colors = useTheme();
  return <Card title="Preview dashboard state">
    <View style={styles.fixtures}>
      {(Object.keys(fixtureLabels) as DashboardFixtureName[]).map((name) => {
        const selected = value === name;
        return <Pressable key={name} accessibilityRole="button" accessibilityLabel={`Show ${fixtureLabels[name]} dashboard fixture`}
          accessibilityState={{ selected }} onPress={() => onChange(name)}
          style={[styles.fixture, { backgroundColor: selected ? colors.primarySoft : colors.surface,
            borderColor: selected ? colors.primary : colors.border }]}>
          <UiText variant="caption">{fixtureLabels[name]}</UiText>
        </Pressable>;
      })}
    </View>
  </Card>;
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  row: { minHeight: 48, borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  fixtures: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  fixture: { flexGrow: 1, flexBasis: '30%', minHeight: 48, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderRadius: 14, paddingHorizontal: spacing.sm },
});
