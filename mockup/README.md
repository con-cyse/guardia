# Guardia HTML mockup

Open **index.html** in a modern browser. No installation, build step, server, internet connection, or account is needed. Keep the files and `assets` folder together. The legal-document link uses the draft in the parent project folder.

The initial view is the adult Today dashboard. Use the sidebar or mobile navigation to explore. Resize the browser for the phone layout. The sun button switches light/dark themes; Settings also supports system appearance.

## Walkthrough

1. **Today:** see counted time, remaining time, daily budget, app breakdown, reset time and monitoring status. Use the bottom preview controls for the 80% warning, exhausted budget, incomplete data, interrupted access, empty usage and offline states.
2. **Selected apps:** search and select sample apps, save changes, and edit the shared daily budget (0–1440 minutes). Essential apps cannot be selected. Removing apps preserves recorded usage; no selections pauses monitoring.
3. **Profiles:** add up to five child profiles with separate authorization, edit aliases, switch manually, and delete with confirmation. Switching into a child profile opens child mode; sensitive routes require the simulated guardian gate.
4. **Settings:** pause/resume from Today, change appearance, grant an override until midnight, review device access, or open recovery/sign-out flows.
5. **Privacy & data:** preview consent withdrawal, profile/local deletion, account export/deletion email confirmation and privacy requests. Local export downloads a JSON file containing fictional data. Cloud and support requests are never sent.
6. **Onboarding:** use “View onboarding” below Today or “Walk through setup” in Settings. Explore account creation/sign-in, verification, guardian PIN introduction, independent monitoring choice and app setup.
7. **Break screen:** select the exhausted scenario and open the break screen. “Got it” acknowledges the reminder without restoring time.

**Demo guardian PIN: `1234`.** Five incorrect attempts simulate a five-minute lockout. Restart demo or reload to restore all fictional defaults. All state is held in memory; nothing is stored in local storage or submitted to a service. Do not enter real credentials or personal information.

## Files and scope

- `index.html`: generated standalone entry point, with the initial dashboard already rendered as static HTML.
- `styles.css`: responsive layouts, shared design-system palette, light/dark appearance.
- `app.js`: generated browser bundle; all code runs in a private scope, avoiding browser globals such as `window.top`.
- `src/components/`: reusable buttons, icons, headings, setting rows, dialogs, guardian gate, navigation, preview controls and dashboard cards (`UsageSummary`, `UsageBreakdown`, `BreakIdea`, `DailyRhythm`).
- `src/pages/`: separate Today, Apps, Profiles, Settings, Access, Privacy, Help, Break and Onboarding screens composed from shared components.
- `src/data/fixtures.js` and `src/state.js`: fictional app/profile fixtures and temporary demo state.
- `src/controllers.js`: budget, profile, consent, export and other demo actions.
- `src/app.js`: navigation, rendering, theme handling and event wiring.
- `src/index.template.html`: HTML shell used by the build.
- `scripts/build.cjs`: dependency-free component bundler and static dashboard renderer.
- `tests/mockup.spec.cjs`: real-browser regression checks using Playwright and installed Microsoft Edge.
- `assets/`: existing Guardia brand image and bundled Open Runde fonts with their OFL license.

## Editing components

This uses plain JavaScript rendering functions as components. Pages compose these functions; controllers update in-memory state and trigger rendering. The build combines the files into one private closure, so opening the generated HTML works directly from disk or through VS Code Live Server without a runtime framework, module server or CDN.

Edit files under `src/`, then rebuild from the `mockup` folder:

```powershell
npm run build
```

No dependency installation is needed to build or view. To run the browser tests with Microsoft Edge installed:

```powershell
npm ci
npm test
```

After rebuilding, refresh your existing `http://127.0.0.1:5500/mockup/index.html` tab. Use Ctrl+Shift+R if the browser has cached the old script. Do not edit generated `app.js` or `index.html` directly.

Coverage follows UC01–UC10 in `ScreenTimeApp_SRS.md`. This is a reviewable interface mockup, not the Android implementation. Android permissions, monitoring, restriction, secure PIN storage, idle session expiry, automatic midnight rollover, Supabase authentication, cloud jobs and actual email are not implemented. Preview date/time and usage are fixed synthetic examples. The demo gate is JavaScript and provides no security; production authorization belongs in the native layer.

Validation: build passed and all six Playwright tests passed in headless Microsoft Edge. Checks cover initial rendering without browser-global collisions, screen navigation, budget edits, exhausted-budget acknowledgment, app search/selection, child route gating, onboarding, offline cloud actions, mobile overflow, dark theme and the dashboard with JavaScript disabled. Desktop and mobile-dark screenshots were visually reviewed. Native/device accessibility and enforcement are outside this mockup.
