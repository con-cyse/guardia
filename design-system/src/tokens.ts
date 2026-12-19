/** Platform-neutral: numbers are dp/sp in native, px in the web specimen. */
export const foundations = {
  fontFamily: 'Open Runde', // Verified on Tarsi's website; native app font unverified.
  spacing: { none: 0, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 },
  radius: { small: 8, control: 14, card: 24, pill: 999 },
  type: { caption: {size:12,lineHeight:18}, label:{size:14,lineHeight:20}, body:{size:16,lineHeight:24}, title:{size:24,lineHeight:32}, display:{size:40,lineHeight:48} },
  weight: {regular:'400',medium:'500',semibold:'600',bold:'700'},
  motion: { fast:120, standard:180, gentle:240, reduced:0 },
  touchTarget:48,
  icon:{small:20,standard:24,strokeWidth:1.8},
} as const;
export const themes = {
  light: { background:'#DFE3DC',surface:'#EAECE5',subtle:'#D5DDD5',text:'#263A3D',muted:'#4C6062',border:'#AFBDB4',primary:'#245C83',onPrimary:'#EAECE5',primarySoft:'#D5E1E7',success:'#326A4C',successSoft:'#D6E3D5',warning:'#78531D',warningSoft:'#EADFC7',danger:'#864530',dangerSoft:'#E8D9D0',focus:'#245C83',track:'#BECFC1' },
  dark: { background:'#101C21',surface:'#192A30',subtle:'#23383E',text:'#ECF4F2',muted:'#B1C4C5',border:'#486068',primary:'#A3CEE9',onPrimary:'#102D40',primarySoft:'#233E50',success:'#A0D7B0',successSoft:'#213E30',warning:'#EDC884',warningSoft:'#403522',danger:'#EDB19B',dangerSoft:'#432F29',focus:'#A3CEE9',track:'#3D5650' },
} as const;
export type ThemeName = keyof typeof themes;
export type Theme = { [K in keyof typeof themes.light]: string };
export function cssVariables(mode:ThemeName):Record<string,string> {
  return {
    ...Object.fromEntries(Object.entries(themes[mode]).map(([key,value])=>[`--${key}`,value])),
    ...Object.fromEntries(Object.entries(foundations.spacing).map(([key,value])=>[`--space-${key}`,`${value}px`])),
    ...Object.fromEntries(Object.entries(foundations.radius).map(([key,value])=>[`--radius-${key}`,`${value}px`])),
    ...Object.fromEntries(Object.entries(foundations.type).flatMap(([key,value])=>[[`--type-${key}`,`${value.size}px`],[`--leading-${key}`,`${value.lineHeight}px`]])),
    '--touch-target':`${foundations.touchTarget}px`,
  };
}
