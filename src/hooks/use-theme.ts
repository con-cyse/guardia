import { createContext, useContext } from 'react';

import { Colors } from '@/constants/theme';

export type ThemePreference = 'system' | keyof typeof Colors;

export const ThemeContext = createContext<{
  scheme: keyof typeof Colors;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}>({ scheme: 'light', preference: 'system', setPreference: () => {} });

export function useAppearance() {
  return useContext(ThemeContext);
}

export function useTheme() {
  return Colors[useAppearance().scheme];
}
