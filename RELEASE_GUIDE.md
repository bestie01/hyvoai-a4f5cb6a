# Hyvo Stream Studio v2.5.3 — Release Guide

## Release at a glance

- **Version:** `2.5.3`
- **Tag:** `v2.5.3`
- **Workflow:** `Desktop App Release`
- **Highlights:** resumable shark-led first-stream setup, honest account/device/scene/destination readiness, website and cockpit shark visuals, and transparent OBS overlay behavior.

## 1. Version checklist

Confirm all three sources say `2.5.3`:

```text
package.json
 electron/package.json
src/lib/app-version.ts
```

Run the automated consistency check:

```bash
npx vitest run src/test/app-version.test.ts
```

## 2. Pre-release checks

Use Node.js 22 to match CI. Keep the root `.npmrc` CUDA-download skip setting: Hyvo uses browser inference, not the optional ONNX Linux server GPU archive. The Linux runner installs `libcrypt1`, `fakeroot` and `rpm` before building, then validates both release artifacts. Vite, its Rollup dependency and the PWA plugin are pinned to the verified versions.

```bash
npm install
oj typecheck -b --noEmit
npx vitest run
npm run lint
npm run build
```

Review the preview at desktop and mobile sizes. Check the landing page, pricing, first-run guide, returning-user behavior and `/overlay/copilot`. The overlay must remain transparent and free of navigation, update prompts, shortcuts and the shark.

Do not include account tokens, stream keys, signing credentials or Supabase secrets in commits, logs or release notes.

## 3. Run the desktop release

1. Open the repository in GitHub.
2. Select **Actions**.
3. Select **Desktop App Release**.
4. Choose **Run workflow**.
5. Enter **2.5.3** as the version.
6. Wait for the Windows, macOS, Linux and release jobs to finish.

The workflow creates or updates the `v2.5.3` GitHub release. Platform jobs never publish directly. After their artifacts are collected, existing assets for that tag are cleaned before the single final upload, and the release action also allows replacement to prevent duplicate-asset failures.

## 4. Expected release assets

- `Hyvo-Stream-Studio-Setup-2.5.3.exe`
- `Hyvo-Stream-Studio-2.5.3-x64.dmg`
- `Hyvo-Stream-Studio-2.5.3-arm64.dmg`
- macOS x64 and arm64 `.zip` files
- `Hyvo-Stream-Studio-2.5.3.AppImage`
- `Hyvo-Stream-Studio-2.5.3.deb`
- Platform `latest*.yml` update manifests

If any filename differs, rebuild rather than renaming an installer without its update manifest.

## 5. Website and installed-app verification

The download page discovers assets from GitHub Releases automatically. Once `v2.5.3` is published:

1. Refresh the website download page.
2. Confirm the selected Windows, macOS and Linux downloads point to 2.5.3 assets.
3. Install each available desktop build and confirm the cockpit displays 2.5.3.
4. Test system-browser sign-in and the return to the desktop app.
5. Test updating from the previous release, especially the Windows `.exe` download.
6. Link real Twitch and YouTube accounts and verify connected, disconnected, error and expired states.
7. Review camera/microphone permissions, saved scenes, stream details and destinations in the guide.
8. Start a controlled test broadcast manually from Studio; finishing the guide never starts one.

## 6. Release notes template

```markdown
## Hyvo Stream Studio 2.5.3

### New
- Shark-guided, resumable first-stream checklist.
- Shark companion on the website preview and at the center of the desktop cockpit.

### Improved
- Real Twitch/YouTube connection, expiration and error states.
- Honest camera, microphone, saved-scene, stream-detail and destination readiness.
- Reduced-motion support and a clean transparent OBS overlay.

### Verification
- Version consistency and readiness unit tests.
- Desktop and mobile website checks.

Real account linking and broadcast delivery should be validated in the installed app before announcement.
```
