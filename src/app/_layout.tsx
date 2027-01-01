import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { ThemeContext, type ThemePreference } from '@/hooks/use-theme';
import { AppBudgetProvider } from '@/features/apps/AppBudgetContext';
import { GuardianPinProvider } from '@/features/guardian/GuardianPinContext';

export default function RootLayout() {
  const system = useColorScheme();
  const [preference, setPreference] = useState<ThemePreference>('system');
  const scheme = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  const colors = Colors[scheme];
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, background: colors.background,
    card: colors.surface, text: colors.text, border: colors.border, primary: colors.primary } };

  return (
    <ThemeContext.Provider value={{ scheme, preference, setPreference }}>
      <AppBudgetProvider>
        <GuardianPinProvider>
          <ThemeProvider value={theme}>
            <Stack screenOptions={{ headerShown: false, animation: 'none' }} />
            <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          </ThemeProvider>
        </GuardianPinProvider>
      </AppBudgetProvider>
    </ThemeContext.Provider>
  );
}
