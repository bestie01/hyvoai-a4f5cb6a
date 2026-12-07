# Paddle hosted checkout with Stripe-safe subscription access

## Goal
Add Paddle hosted checkout for Hyvo’s existing plans and update paid access from verified Paddle webhooks, while leaving the two active Stripe subscribers and their billing records intact.

## Confirmed plan catalog
- Starter: $5/month.
- Pro: $15/month with a 14-day trial.
- Year One: $30/year with a 14-day trial.

The shark remains a desktop pet; this billing work will not add it to the website or OBS overlay.

## Work
1. **Keep the providers separate** — Preserve the existing Stripe subscriber rows, Stripe webhook, and Stripe customer portal. Block Paddle checkout for an account with an active Stripe subscription to prevent duplicate billing; those users continue managing Stripe.
2. **Store Paddle state safely** — Add a Paddle-specific subscription record linked to the signed-in user, with RLS that lets the user read only their own status and allows trusted server code to update it. Keep customer/subscription IDs, plan, lifecycle status, period end, and event ordering data separate from Stripe.
3. **Create hosted checkout** — Add an authenticated Supabase Edge Function that validates the plan, creates a Paddle transaction using the configured plan price, attaches the authenticated user ID as server-controlled metadata, and returns Paddle’s hosted checkout URL. Never grant a plan based only on the browser return.
4. **Process verified webhooks** — Add a Paddle webhook endpoint that verifies the raw-body signature, handles completed transactions and subscription lifecycle changes, and safely ignores duplicate or out-of-order events. Only active and trialing Paddle subscriptions grant paid access; cancellation, pause, or payment problems update the displayed state without touching Stripe records.
5. **Connect the app flow** — Route new eligible upgrades through Paddle, make subscription refresh read Paddle-owned state without letting Stripe checks overwrite it, and adapt the success page to wait for confirmed Supabase state. Keep Stripe management for current Stripe subscribers.
6. **Secure account setup** — Deploy the webhook endpoint before requesting the Paddle API key and notification signing secret through Lovable’s secure form. Configure the three Paddle price IDs to match the confirmed catalog. Start in test mode; only enable live checkout after the test checkout and webhook round trip pass.
7. **Verify** — Add focused tests for plan-to-price mapping, Stripe/Paddle separation, webhook signature and event ordering, then run project tests, TypeScript, lint on touched files, and the production build. Check the pricing-to-checkout UI where a signed-in session is available.

## Technical details
- This project uses an external Supabase project, so use custom Paddle API calls from Edge Functions rather than Lovable-managed Paddle payments.
- Keep `public.subscribers` as the existing Stripe source of truth; store Paddle subscriptions separately with explicit authenticated-read and service-role grants/RLS.
- Use Paddle’s transaction API for hosted checkout, and verify webhook signatures against the exact raw request body before processing.
- Keep Paddle credentials server-only in Supabase Edge Function secrets; never place provider keys in client code or database rows.
- Do not change authentication, plan limits, AI gating, the desktop shark, or Electron auto-updater behavior.

## Not included
Automatic migration or cancellation of the two existing Stripe subscriptions, live billing before test verification, or changes to the shark’s desktop-pet behavior.
