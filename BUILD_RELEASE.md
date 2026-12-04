# Hyvo Stream Studio 2.5.3 — Build Guide

This guide matches the current Electron builder configuration and the **Desktop App Release** workflow. The release version is **2.5.3** and the Git tag is **v2.5.3**.

## 1. Confirm the version

These three values must match:

- `package.json`: `"version": "2.5.3"`
- `electron/package.json`: `"version": "2.5.3"`
- `src/lib/app-version.ts`: `APP_VERSION = "2.5.3"`

The version-consistency test checks this automatically:

```bash
npx vitest run src/test/app-version.test.ts
```

## 2. Prepare and verify

From the project root:

```bash
npm install
oj typecheck -b --noEmit
npx vitest run
npm run build
```

Lint can also be run with `npm run lint`; address any reported issues before treating the release as fully verified.

Do not expose provider tokens, stream keys, signing credentials or Supabase secrets in release notes, logs or screenshots.

## 3. Build locally (optional)

Build the web assets and synchronize them into Electron:

```bash
npm run build
npx cap sync electron
cd electron
npm install
```

Then run the command for the current platform:

```bash
# Windows x64
npm run build:win

# macOS x64 and arm64
npm run build:mac

# Linux AppImage and Debian package
npm run build:linux
```

The pinned artifact names are:

| Platform | Artifact |
| --- | --- |
| Windows | `Hyvo-Stream-Studio-Setup-2.5.3.exe` |
| macOS Intel | `Hyvo-Stream-Studio-2.5.3-x64.dmg` and `.zip` |
| macOS Apple Silicon | `Hyvo-Stream-Studio-2.5.3-arm64.dmg` and `.zip` |
| Linux | `Hyvo-Stream-Studio-2.5.3.AppImage` |
| Linux Debian | `Hyvo-Stream-Studio-2.5.3.deb` |

The Windows update manifest must reference the exact `.exe` filename above. Do not rename only one asset after building; rebuild and keep the installer and update manifest together.

## 4. Test the installers

Before publishing, install the artifacts on real machines and verify:

- The installed app and cockpit both report **2.5.3**.
- A fresh sign-in opens the system browser and returns to the cockpit without a blank screen.
- The first-run guide opens, saves progress and resumes after closing and reopening it.
- Returning users are not forced through the completed guide.
- Expired Twitch or YouTube sessions show **Reconnect**, not ready.
- Camera/microphone permission results and saved scenes are reported accurately.
- The shark respects reduced-motion settings.
- `/overlay/copilot` is transparent and contains no app chrome or shark.
- Windows update download finds the matching 2.5.3 installer.

Real Twitch/YouTube authorization and broadcast delivery cannot be verified from a marketing-page preview.

## 5. Release through GitHub Actions

Use **Actions → Desktop App Release → Run workflow** and enter `2.5.3`. The Windows, macOS and Linux jobs build with `--publish never` and upload artifacts only. After all three succeed, the final job removes stale assets for an existing `v2.5.3` release and publishes the pinned artifacts together, preventing duplicate-asset 422 failures on reruns.

After completion:

1. Open the GitHub `v2.5.3` release.
2. Confirm every expected installer and `latest*.yml` manifest is present.
3. Download each asset once and confirm its filename and version.
4. Open the Hyvo website download page and confirm it selects the 2.5.3 assets.
5. Test an update from the previous installed version before announcing the release.

The website reads GitHub Releases dynamically; no installer binaries belong in the web repository.
