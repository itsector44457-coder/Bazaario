# Bazaario — Security Incident Runbook

Practical response steps for common incidents. Fill in the bracketed owner
contacts/monitor locations for your deployment. **Never paste secret values
into tickets, chat, or this document.**

## 1. Suspected secret leak (JWT_SECRET, Razorpay keys, DB password, SMTP, Cloudinary, MSG91)

Stop-the-bleeding first (rotation invalidates the leaked credential):

1. **Rotate `JWT_SECRET`** in the backend host env → every access token and
   refresh token is invalidated instantly (JWT signatures no longer verify).
   All users must sign in again. (Session cookies carry JWTs, so this is a
   full logout event — acceptable during an incident.)
2. **Razorpay**: regenerate API key/secret and the webhook secret in the
   Razorpay dashboard; update backend env (`RAZORPAY_KEY_ID`,
   `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`); restart backend.
   Update the webhook configuration if the secret changed.
3. **Database**: rotate the app user's password in the Postgres console
   (Neon), update `DATABASE_URL` in backend env, restart. Check Neon
   connection history for unknown sources.
4. **SMTP / MSG91 / Cloudinary**: rotate in each provider console, update env
   (`SMTP_PASS`, `EMAIL_FROM` if changed, `MSG91_AUTH_KEY`,
   `CLOUDINARY_API_SECRET`), restart backend.
5. **Redis**: if `REDIS_URL`/`REDIS_PASSWORD` may be exposed, rotate and
   update env; optionally flush `session:*` keys to force re-login.
6. Search git history for the leaked value (`git log -S '<name>'` /
   GitHub secret scanning) — variable **names** only in tickets. If a real
   value was ever committed, treat it as compromised forever even after
   history rewrite; rotation above is the fix.
7. Review logs around the leak window for misuse (see §5).

## 2. Suspected account takeover (customer / seller / admin)

1. Confirm signals: login-alert emails/notifications the user didn't trigger,
   password changed, orders placed strangely.
2. Contain:
   - Admin panel → ban/suspend the account (`is_active=false`) — refresh
     tokens stop working immediately (DB re-check on refresh).
   - Or force a password reset: a password reset sets the session cutoff, so
     all existing refresh sessions are revoked at next refresh.
3. Preserve evidence: backend logs for the account's login events
   (login-failure counter `loginfail:*` keys expiring is normal — check
   app logs instead), order history IP/context if logged.
4. Notify the user via a **known-good channel** (registered email/phone),
   advise changing passwords **everywhere reused**, enable protections
   (long unique password; OTP login).
5. If the affected account is an **admin**: also rotate `JWT_SECRET`
   (§1 step 1), review admin-created shops/users/payouts in the window,
   and check Email Center logs (`admin_email_logs`) for misuse.

## 3. Fraudulent orders / payment anomalies

1. In Razorpay dashboard: identify the payment/order IDs; dispute/refund via
   dashboard only (never via ad-hoc scripts; no refunds are issued from
   tests/tooling).
2. Backend logs: search for `Razorpay webhook amount mismatch` and
   `INVALID_WEBHOOK_SIGNATURE` spikes — phones home if signature attacks occur.
3. Contain: cancel unshipped fraudulent orders (admin panel); ban offending
   accounts if clearly abusive.
4. Check whether the issue is price tampering: orders store server-computed
   totals — compare `orders.total` vs `order_items` sums for affected orders.
5. Duplicate-order complaints: check `orderidem:*` Redis keys TTL (24 h) —
   after expiry a retry can create a new order; look at order timestamps.

## 4. Suspected database exposure / data leak (e.g. KYC fields)

1. Treat `pan_number`, `aadhaar_number`, `bank_account`, `ifsc_code` as the
   sensitive set. Check Neon console for connection anomalies; rotate DB
   credentials (§1 step 3) if exposure is plausible.
2. Take a snapshot before making changes.
3. Determine scope from query logs/access patterns if available; assume
   public shop fields were the exposure path historically — verify the
   current API responses with a browser/curl (no KYC keys should appear).
4. Regulatory duties (DPDP Act) and user notification decisions are for the
   business owner — document facts (what, when, how many rows) early.

## 5. Where to look (logs & signals)

- Backend process logs: startup, login audits are emailed/notified; watch for
  `Redis unavailable — using in-memory fallback` (rate limits degraded),
  `Razorpay webhook * mismatch`, OTP send failures, payout/job errors.
- **Location:** [fill in: host log panel / `logs/` directory / Vercel logs].
- Email Center → History tab (Super Admin): every admin-panel email send.
- Razorpay dashboard → Webhooks: delivery success/failure per event.
- Vercel dashboard → deployments/logs for the frontend; verify Production
  deployments are from `main`.
- Redis: keys of interest during incidents — `loginfail:*` (brute force),
  `authz_cutoff:<userId>` (revocation), `session:*` (active refresh tokens).

Log hygiene rules: never log tokens, OTP values, passwords, card/payment
payloads, or full `Authorization` headers. The codebase was audited for this;
keep new logging consistent.

## 6. Service-degradation playbooks

- **Redis down**: app falls back to in-memory stores (per-instance). Sessions/
  OTPs may not survive restarts; rate limits weaken. Fix Redis, then confirm
  `✅ Redis connected` in logs. Do **not** set
  `REDIS_TLS_REJECT_UNAUTHORIZED=false` as a permanent fix — only while
  diagnosing a certificate problem.
- **Phone OTP down (503 `OTP_NOT_CONFIGURED` / MSG91 errors)**: by design in
  production without MSG91. Users can still use password/email OTP/Google
  login. Fix MSG91 keys/template in env and restart.
- **Login lockout false positives**: the per-identifier lockout lasts ≤15 min
  (`loginfail:*` TTL). A legitimate user locked out can wait it out or use
  OTP/Google login. Clearing one key requires Redis access — prefer waiting.
- **Webhook processing down**: Razorpay retries deliveries; `verify` endpoint
  (client callback) also marks orders paid. Fix the secret/config, then let
  retries drain; check for duplicate processing (guarded by `pending` status).

## 7. Rollback

- Code: revert the merge commit and redeploy backend + frontend.
- Data: this release made **no schema changes**; nothing to roll back.
  Additive Redis keys expire on their own.
- If a bad deploy corrupts sessions: flushing `session:*` forces clean
  re-login; rotating `JWT_SECRET` is the nuclear option (see §1).

## 8. Backup & restore (verify, don't assume)

- [dashboard] Confirm automated backups/PITR retention on the production
  Postgres (Neon) project and **test a restore** into a scratch project
  quarterly. This runbook intentionally does not claim backups exist —
  verify in the console and record the retention window here: [fill in].
- Before any future migration: manual snapshot + restore drill.
- Redis is a cache/session store and is **not** a system of record — expect
  session loss on restore; users re-login.

## 9. Severity quick guide

| Signal | Severity | First move |
|---|---|---|
| KYC/bank fields visible in any public API response | Critical | §4 + hotfix/revert |
| Admin account compromised | Critical | §2 admin path + rotate JWT_SECRET |
| Secret value found in git/chat/ticket | High | §1 rotation |
| Webhook signature failure spike | Medium | §3, check Razorpay dashboard |
| Redis fallback warning in logs | Medium | §6 Redis |
| Single-account lockout complaints | Low | §6 (wait ≤15 min) |

Owner contacts: [fill in — platform owner, on-call, provider support links].
