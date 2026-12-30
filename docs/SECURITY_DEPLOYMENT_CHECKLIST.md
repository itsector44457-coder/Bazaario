# Bazaario — Security Deployment Checklist

Steps to ship this security release safely and verify production hardening.
Items marked **[dashboard]** must be done in a hosting console — they cannot
be verified from the repository.

## 1. Before deploying

- [ ] **MSG91 configured in production** (backend env): `MSG91_AUTH_KEY`,
      `MSG91_SENDER_ID`, `MSG91_TEMPLATE_ID`. Without it, phone-OTP login now
      returns 503 by design (fail-closed). If phone OTP is unused, confirm the
      email-OTP (SMTP) path works end-to-end instead.
- [ ] **Redis is real in production**: backend `REDIS_URL` points to a managed
      Redis (not `redis://localhost:6379`). Watch logs after deploy for
      `Redis unavailable — using in-memory fallback` — if that warning appears,
      rate limits, login lockout and session cutoffs degrade to per-instance.
- [ ] **Redis TLS**: the code now verifies certificates by default. If your
      Redis provider uses a private CA and connections fail after deploy, set
      `REDIS_TLS_REJECT_UNAUTHORIZED=false` **temporarily** and fix the
      certificate chain properly. Variable name only — never commit values.
- [ ] **`NODE_ENV=production`** on every non-local environment. (In
      `development` without MSG91, a fixed dev OTP `123456` is accepted —
      this must never be reachable in staging/production.)
- [ ] **Separate secrets per environment** **[dashboard — Vercel / host]**:
      Preview/Staging must use different `JWT_SECRET`, `DATABASE_URL`,
      Razorpay **test** keys, and a throwaway database. Never share production
      `DATABASE_URL` with preview deployments.
- [ ] **Database backup verified** **[dashboard — Neon]**: confirm automated
      backups / point-in-time recovery are enabled for the production
      Postgres project and take a manual snapshot before deploy day
      (this release has no migration, but hygiene stands).
- [ ] **Image hosts sanity**: products/shops images are expected on
      `res.cloudinary.com` (uploads), `lh3.googleusercontent.com` (Google
      avatars), `images.unsplash.com` (demo), or same-origin. If sellers
      hotlink other hosts in legacy data, those images will break via
      `next/image` — decide whether to re-host them to Cloudinary first.

## 2. Deploy sequence

1. Deploy **backend** (API) first. New typed tokens are backward compatible;
   legacy tokens work during the sunset window.
2. Optionally flush Redis `session:*` keys to force a global re-login and
   instantly retire all legacy (typeless) tokens. Skipping this is safe —
   they expire within 30 days.
3. Deploy **frontend** (Vercel production from `main`).
4. Smoke-test immediately (section 4).

Rollback: revert the merge commit and redeploy both apps. No database
rollback is needed (no migrations in this release).

## 3. Hosting dashboard hardening **[manual steps]**

### Vercel (frontend project)
- [ ] Settings → Git: Production Branch = `main` (verify; this was configured
      previously — re-confirm it still points at `main`).
- [ ] Settings → Deployment Protection: enable protection for **Preview**
      deployments (Vercel Authentication) so previews aren't publicly
      reachable with production-like env vars.
- [ ] Environment Variables: verify Production vs Preview separation (see §1).
- [ ] **Vercel Firewall / WAF**: enable managed rules; add rate-limit rules
      as an edge layer for auth paths (suggested starting points — tune to
      your traffic; the app also enforces its own Redis-backed limits):
  - `/api/v1/auth/login*`, `/api/v1/auth/register*`, `/api/v1/auth/*otp*`,
    `/api/v1/auth/forgot-password`: strict (e.g. 10/min/IP burst, then block/challenge)
  - `/api/v1/orders` POST: moderate per-IP rule
  - Keep product browsing/search unblocked for crawlers; prefer "challenge"
    over hard block where false positives are likely (shared carrier NAT IPs).
- [ ] Enable Bot Protection / automatically managed challenge rules if your
      plan includes them.

### Backend host (wherever the Express API runs)
- [ ] TLS termination in front (nginx/PM2 ecosystem config exists in-repo):
      redirect HTTP→HTTPS, modern TLS only.
- [ ] App must trust exactly one proxy hop (`trust proxy` is already set to 1 —
      keep nginx as the single hop so client IPs for rate limits are correct).
- [ ] Logs: ensure backend logs are shipped somewhere retained (host/Vercel
      logs, `logs/` dir). **Never** log tokens/OTPs/secrets — the code was
      audited for this; keep it that way in future changes.

### Database (Neon / Postgres)
- [ ] Connection pooling enabled (serverless-friendly), SSL required.
- [ ] Runtime app user should not own the schema if you can separate
      migration credentials (least privilege) — roadmap item if not done.
- [ ] Confirm who has dashboard access; enable MFA for all team accounts.

### Razorpay dashboard
- [ ] Webhook URL points at `…/api/v1/payments/webhook` and
      `…/api/v1/subscriptions/webhook`; webhook secret set in backend env
      (`RAZORPAY_WEBHOOK_SECRET`) — **distinct** from the API key secret.
- [ ] Test-mode keys on staging/preview only; live keys only in production env.
- [ ] Confirm IP allowlisting of webhook sources if Razorpay supports your plan.

## 4. Post-deploy smoke tests (staging first, then production)

- [ ] Password login (shopper, seller, admin) + wrong-password ×10 →
      expect generic 401s, then 429 `TOO_MANY_ATTEMPTS` on the 11th try.
- [ ] Phone OTP login requested twice within 30 s → second returns 429
      `OTP_COOLDOWN`. Email OTP signup/login still works.
- [ ] Google login works (shopper + seller).
- [ ] Refresh flow: sign in, wait for access expiry (15 min) or clear the
      access token → app silently refreshes via cookie; logout fully ends
      the session; refresh after logout fails.
- [ ] Password reset: request link, reset, then confirm the *old* session
      (second browser) is kicked out on next refresh.
- [ ] Place an order (Razorpay test mode): pay → order paid/confirmed;
      double-click Pay → only one order created.
- [ ] Razorpay webhook: check backend logs for signature acceptance; trigger
      a deliberately bad-signature POST to the webhook URL (curl) → expect 400.
- [ ] Invoice PDF download still works (buyer + seller views).
- [ ] Public shop pages load; `GET /api/v1/shops/<id>` response contains **no**
      `pan_number` / `aadhaar_number` / `bank_account` / `ifsc_code` keys.
- [ ] Chat: customer↔seller messages deliver live; a second customer cannot
      read the first customer's conversation (check via socket room behavior
      in browser devtools or trust the server-side checks + code review).
- [ ] Browser console on a few pages: note any
      `Content-Security-Policy-Report-Only` violations (expected during the
      report-only week; fix sources, then promote — next section).
- [ ] Admin panel: shops/users/orders/email center all functional.

## 5. CSP promotion (about a week after deploy)

1. Collect `Content-Security-Policy-Report-Only` violations from production
   browser consoles / a report endpoint if you add one.
2. Fix legitimate sources (add exact hosts to the directive in
   `next.config.ts`); remove `'unsafe-eval'` if nothing needs it (Next.js
   dev-only mostly), keep `'unsafe-inline'` for scripts/styles only if
   required, or move to nonces.
3. Rename the header key to `Content-Security-Policy` (enforcing) in a
   follow-up PR; monitor for breakage (checkout popup, Google sign-in,
   analytics) for 48 h.

## 6. Ongoing

- [ ] Weekly: review backend auth logs (429 spikes, webhook failures,
      `Redis unavailable` warnings).
- [ ] Monthly: `npm audit` in both packages; track the zod v4 and uuid
      follow-ups in `SECURITY_IMPLEMENTATION.md`.
- [ ] Quarterly: rotate `JWT_SECRET`, Razorpay secrets, SMTP and DB
      passwords per the incident runbook; review dashboard access lists;
      restore-test a database backup.
- [ ] Admin accounts: use unique strong passwords now; MFA when implemented.
