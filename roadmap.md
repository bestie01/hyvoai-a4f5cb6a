# Desktop cockpit rebuild
- [x] Replace the website-like cockpit with an immersive desktop command center based on the provided reference.
- [x] Make Hyvo's streaming persona and voice interactions concise, accurate, and usable.
- [x] Wire the OBS overlay route (/overlay/copilot) into the router + cockpit link button.
- [ ] Verify on desktop with real Twitch/YouTube accounts (blocked: needs the user's signed-in desktop app).

# Hyvo v2.5.3
- [x] Repair the production dependency/build failure and verify the exact root install/build commands, including generated PWA worker.
- [x] Repair Linux CI dependencies and verify local AppImage and Hyvo-Stream-Studio-2.5.3.deb packaging (Debian metadata confirms version 2.5.3).
- [x] Run 33 regression tests, TypeScript, focused lint and actionlint; prepare the verified source-only release commit.
- [x] Synchronize package, Electron and displayed app versions to 2.5.3.
- [x] Replace the generic tour with a resumable first-stream checklist using real account, device, saved-scene, draft and destination state.
- [x] Distinguish guide completion from broadcast configuration readiness; never imply the checklist started a broadcast.
- [x] Treat expired Twitch/YouTube tokens as needing reconnection, never as broadcast ready.
- [x] Add reduced-motion shark guidance and completion animation to setup.
- [x] Add the shark to the website hero, product preview and cockpit center.
- [x] Update BUILD_RELEASE.md and RELEASE_GUIDE.md for v2.5.3.
- [ ] Run the Desktop App Release workflow for 2.5.3 and test the installers/update path (blocked: user-run workflow and installed apps).

# Landing page upgrade
- [x] Lead with an outcome-focused desktop co-pilot offer and clearer download priority.
- [x] Add a silent looping desktop product preview (9s seamless loop, status bar above the frame).
- [x] Add an accessible interactive capability explorer.
- [x] Replace unverified usage claims with factual platform and product signals.
- [x] Verify desktop and mobile rendering of the redesigned landing page (video plays, no console errors, no horizontal overflow on phone).

# Plan limits and shark companion
- [x] Display AI and destination limits clearly on pricing, from the limits defined in code.
- [x] Enforce daily AI usage and plan destination caps everywhere the app uses them, with an upgrade prompt.
- [x] Keep the shark companion and app chrome out of the transparent OBS overlay.
- [x] Verify project checks and preview behavior.

# Quality pass
- [x] Fix console errors and TypeScript/ESLint issues found in touched files.
- [x] Accessibility: alt text, focus, labels, contrast, reduced motion for shark and hero animations.
- [x] Mobile landing page: no horizontal overflow, adequate tap targets.
- [x] Unique title/description per route; lazy-load the product video and large images.
- [x] Site version numbers match package.json and electron/package.json (synced to 2.5.3).
- [ ] Clear the repository-wide legacy ESLint backlog outside the v2.5.3 files (198 existing errors were present before this round).

# Motion-led upgrade
- [x] Add the shark-led motion and visual hierarchy to the website, guided setup and cockpit without changing auth, payments or updater behavior.

# Paddle checkout migration
- [ ] Add Paddle-only subscription storage and RLS without changing existing Stripe subscriber records.
- [ ] Add authenticated Paddle hosted checkout and signature-verified, ordered webhook updates.
- [ ] Route eligible new upgrades through Paddle and preserve Stripe billing management for active Stripe subscribers.
- [ ] Add focused plan mapping, provider separation, and webhook validation tests; run build, typecheck, and touched-file lint.
- [ ] Configure Paddle credentials, webhook destination, and plan price IDs securely; verify test checkout and webhook round trip (blocked until credentials/catalog setup).
