# Architecture rules
- Electron uses HashRouter and opens /cockpit; the web root remains the marketing site because the desktop workspace is a separate experience.
- The cockpit is a full-bleed authenticated workspace that composes the existing voice agent, platform connections, telemetry and actions; do not duplicate their data sources.
- Desktop background artwork is a local project asset, not a remote image, so packaged installs can render offline.
- The shown app version comes from src/lib/app-version.ts and must equal package.json and electron/package.json (a test enforces this) so the site, updater and installers never disagree.
- Plan limit numbers live only in src/lib/plan-limits.ts; pricing copy is derived from them via describePlanLimits so marketing can't drift from enforcement.
- AI entry points spend from the daily budget through useAiGate/consumeAi before calling an AI function; destination caps are enforced in useStreamDestinations. Limit-reached messages use useUpgradePrompt.
- /overlay/* renders no app chrome (title bar, update banners, shortcuts, shark) and keeps a transparent background, because it is an OBS browser source.
