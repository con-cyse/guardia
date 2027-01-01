import { useState } from 'react';
import { useRouter } from 'expo-router';

import { Banner, Button, Card, UiText } from '@/components/ui/primitives';
import { Screen } from '@/components/layout/Screen';
import {
  DashboardFixturePicker,
  BudgetCard,
  UsageBreakdownCard,
} from '@/features/today/components/DashboardCards';
import { dashboardFixtures, fixtureTime, type DashboardFixtureName } from '@/features/scenarios/ui-fixtures';
import { useAppBudget } from '@/features/apps/AppBudgetContext';

const statusLabels: Record<DashboardFixtureName, string> = {
  normal: 'Monitoring is on', warning: 'Monitoring is on', exhausted: 'Monitoring is on',
  incomplete: 'Some usage is unverified', accessInterrupted: 'Usage Access is off', empty: 'Waiting for app selection',
  paused: 'Monitoring is paused', override: 'Temporary app override is active', offline: 'Offline · local monitoring can continue',
};

const noticeTones: Partial<Record<DashboardFixtureName, 'info' | 'warning'>> = {
  warning: 'warning', exhausted: 'warning', incomplete: 'warning', accessInterrupted: 'warning',
  paused: 'info', override: 'info', offline: 'info',
};

function formatReading(value: string) {
  return new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function formatReset() {
  const reset = new Date(fixtureTime);
  reset.setDate(reset.getDate() + 1);
  reset.setHours(0, 0, 0, 0);
  return reset.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export default function TodayScreen() {
  const router = useRouter();
  const appBudget = useAppBudget();
  const [fixtureName, setFixtureName] = useState<DashboardFixtureName>('normal');
  const fixture = dashboardFixtures[fixtureName];
  const showingScenario = __DEV__ && fixtureName !== 'normal';
  const empty = fixtureName === 'empty' || (!showingScenario && appBudget.selectedPackages.length === 0);
  const uncertain = fixtureName === 'incomplete' || fixtureName === 'accessInterrupted' || fixtureName === 'paused';
  const budget = showingScenario && 'budget' in fixture ? fixture.budget : appBudget.dailyMinutes;
  const used = 'used' in fixture ? fixture.used : 'confirmedUsed' in fixture ? fixture.confirmedUsed : 0;
  const remaining = uncertain ? null : Math.max(0, budget - used);
  const lastReliableAt = 'lastReliableAt' in fixture ? fixture.lastReliableAt : null;
  const noticeTone = noticeTones[fixtureName];
  const progressText = uncertain
    ? `${used} minutes confirmed. Some usage was not verified, so remaining time is unknown.`
    : `${used} of ${budget} minutes used. ${remaining} minutes remaining.`;
  const breakdown = showingScenario
    ? [{ label: 'Video', minutes: fixtureName === 'incomplete' ? null : 24 }, { label: 'Games', minutes: fixtureName === 'incomplete' ? null : 18 }]
    : appBudget.selectedPackages.map((packageName) => ({
      label: packageName.split('.').pop()?.replace(/[-_]/g, ' ') ?? packageName,
      minutes: null,
    }));

  return <Screen>
    <UiText variant="display">Today</UiText>
    {__DEV__ ? <DashboardFixturePicker value={fixtureName} onChange={setFixtureName} /> : null}
    {noticeTone ? <Banner message={fixture.copy} tone={noticeTone} /> : null}

    {empty ? <Card title="Make room for balance">
      <UiText>{showingScenario ? fixture.copy : 'Choose the apps you want to include in your daily budget.'}</UiText>
      <Button label="Choose apps" onPress={() => router.push('/apps')} />
    </Card> : <>
      {!showingScenario ? <Card title="Selected apps">
        <UiText>{appBudget.selectedPackages.length} apps share this daily budget.</UiText>
        <Button label="Manage apps and budget" variant="secondary" onPress={() => router.push('/apps')} />
      </Card> : null}
      <BudgetCard used={used} usedLabel={uncertain ? 'Confirmed' : 'Used'} budget={budget}
        remaining={remaining === null ? 'Unknown' : `${remaining} min`}
        progressText={progressText} resetAt={formatReset()} />
      <UsageBreakdownCard items={breakdown} confirmed={uncertain} />
    </>}

    <Card title="Monitoring status">
      <UiText variant="label">{statusLabels[fixtureName]}</UiText>
      <UiText variant="caption" muted>Last reliable reading</UiText>
      <UiText>{lastReliableAt ? formatReading(lastReliableAt) : 'No reliable reading yet'}</UiText>
      {fixtureName === 'override' ? <UiText variant="caption" muted>Override ends at midnight (device time).</UiText> : null}
      {uncertain ? <UiText variant="caption" muted>Unverified time is not counted as zero. Remaining budget is unknown.</UiText> : null}
    </Card>
  </Screen>;
}
