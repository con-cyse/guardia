# Guardia

Mobile application built with Expo SDK 57, React Native, TypeScript, and Expo Router.

## Development

```sh
npm ci
npm start
```

Use `npm run android`, `npm run ios`, or `npm run web` to start for a specific platform. The iOS simulator requires macOS; use a physical device or an EAS development build when developing on Windows.

## Checks

```sh
npm run lint
npm run typecheck
```

## Structure

- `src/app/`: screens and the root navigation layout.
- `src/constants/`: shared light and dark theme colors.
- `src/hooks/`: theme selection and web hydration support.
- `assets/`: app icon and native splash assets, configured in `app.json`.

The app currently opens to an Android capability diagnostic screen for the Milestone 1 device spike. Expo Router screens live under `src/app/`; feature UI and logic live under `src/features/`, and the Android Usage Access bridge is a local Expo module under `modules/guardia-android-capabilities/`.

The Android diagnostic module requires a development build; it is not included in Expo Go. It asks Android whether Usage Access is enabled and can open the matching Settings page. App discovery is limited to launchable apps through Android package visibility. It does not request `QUERY_ALL_PACKAGES`, enforce restrictions, or provide live usage monitoring. Build a new Android development build after changing native module files. Native projects remain generated through CNG.

To build an installable internal Android development client, sign in to Expo and run:

```sh
npx eas-cli@latest build --profile development --platform android
```

Install the resulting APK on the test phone, then start Metro with `npm start` and open the installed Guardia development client. Expo may ask for an Android package identifier during initial EAS setup; choose one you intend to keep for this app.

Launcher and native splash assets are still the default artwork and should be replaced before release.

Install additional dependencies with `npx expo install <package>` to resolve SDK-compatible versions.
