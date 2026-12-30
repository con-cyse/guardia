export const featureAreas = {
  today: 'Today',
  apps: 'Apps',
  profiles: 'Profiles',
  onboarding: 'Onboarding',
  guardian: 'Guardian',
  access: 'Device access',
  privacy: 'Privacy',
  break: 'Screen break',
  help: 'Help',
} as const;

export type FeatureArea = keyof typeof featureAreas;
