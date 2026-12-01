# Desktop cockpit rebuild
- [x] Replace the website-like cockpit with an immersive desktop command center based on the provided reference.
- [x] Make Hyvo's streaming persona and voice interactions concise, accurate, and usable.
- [x] Wire the OBS overlay route (/overlay/copilot) into the router + cockpit link button.
- [ ] Verify on desktop with real Twitch/YouTube accounts (blocked: needs the user's signed-in desktop app).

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
- [x] Fix console errors and TypeScript/ESLint issues found during checks.
- [x] Accessibility: alt text, focus, labels, contrast, reduced motion for shark and hero animations.
- [x] Mobile landing page: no horizontal overflow, adequate tap targets.
- [x] Unique title/description per route; lazy-load the product video and large images.
- [x] Site version numbers match package.json and electron/package.json (synced to 2.5.2).
- [ ] Re-run the Desktop App Release workflow for 2.5.2 so its installers carry 2.5.2 (blocked: user-run workflow).

# Paused
- [ ] Motion-led website + cockpit upgrade with shark (plan drafted; paused for the quality pass).
