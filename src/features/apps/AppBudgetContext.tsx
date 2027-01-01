import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

type AppBudget = { selectedPackages: string[]; dailyMinutes: number };
type AppBudgetContextValue = AppBudget & { save: (value: AppBudget) => void };

const AppBudgetContext = createContext<AppBudgetContextValue | null>(null);

export function AppBudgetProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState<AppBudget>({ selectedPackages: [], dailyMinutes: 120 });
  const context = useMemo(() => ({ ...value, save: setValue }), [value]);
  return <AppBudgetContext.Provider value={context}>{children}</AppBudgetContext.Provider>;
}

export function useAppBudget() {
  const context = useContext(AppBudgetContext);
  if (!context) throw new Error('useAppBudget must be used inside AppBudgetProvider.');
  return context;
}
