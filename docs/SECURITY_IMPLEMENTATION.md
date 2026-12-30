# Bazaario — Security Implementation Notes

**Date:** 2026-12-30 · **Companion:** `SECURITY_AUDIT.md` (findings C1–L8)

## Summary

All Critical and High findings, plus the practical Medium/Low items, are fixed
in code in this change set. **No database migration is required** — every fix
works with the existing schema. New Redis keys are additive and TTL-bound.

## What changed, per finding

| ID | Fix | Key files |
|---|---|---|
| C1 | Public shop endpoints use an explicit column allowlist (`PUBLIC_SHOP_COLUMNS`); `pan_number`, `aadhaar_number`, `bank_account`, `ifsc_code`, `commission_rate`, `owner_id` are never selected publicly. Public list forces `status='approved'` (client `status` param ignored). Shop cache key versioned to `shop:v2:<id>` so pre-fix cached rows (with KYC data) are orphaned immediately. | `modules/shops/shops.service.ts`, cache-invalidators in `admin/auth/seller` services |
| H1 | JWTs carry a `type` claim (`access`/`refresh`); `verifyAccessToken` rejects refresh tokens and vice-versa; `algorithms: ['HS256']` pinned. Legacy typeless tokens accepted during a ≤30-day sunset, then expire naturally. | `utils/jwt.ts` |
| H2 | Refresh requires a valid refresh-type JWT (expired-token fallback removed), then re-checks `is_active` + current role from PostgreSQL on every refresh. | `modules/auth/auth.service.ts` |
| H3 | Per-identifier login failure counter in Redis (keyed by SHA-256 of the identifier): after 10 failures in 15 minutes the identifier gets HTTP 429 until the window passes; counter resets on success. Unknown accounts and password-less accounts run a dummy bcrypt compare (cost 12) to equalize timing. `is_active` is only revealed after a correct password. | `modules/auth/auth.service.ts` |
| M1 | Phone OTP: production without MSG91 now fails closed (503) instead of logging OTPs. Per-phone 30 s resend cooldown + 5/hour cap. Failed MSG91 sends delete the stored OTP and return 502 in production. | `utils/otp.ts` |
| M2 | All Razorpay signature comparisons are constant-time (`timingSafeEqualHex`). Order verify is bound to the paying shopper and only transitions `payment_status='pending'` orders. Orders webhook asserts captured amount (paise) and currency against the server-side order total before marking paid. Subscription verify gained the `pending` guard (idempotent replays succeed); subscription webhook now fails loud (503) when its secret is unconfigured. | `modules/payments/*`, `modules/subscriptions/subscriptions.service.ts`, `utils/cryptoSafe.ts` (new) |
| M3 | `POST /orders` validated by Zod (`orders.schema.ts`): payment method enum, ≤50 item lines, quantity 1–100/line, coupon ≤64 chars, address snapshot ≤16 KB. Duplicate product lines are aggregated. Product rows are locked with `SELECT … FOR UPDATE` (deterministic order) inside the existing transaction — concurrent checkouts can no longer oversell. Optional `idempotency_key` (body field): retries return the original order via a Redis mapping (24 h TTL). Residual note: two *simultaneous* first-time submissions with the same key can both pass the pre-check (no DB unique constraint without a migration); sequential retries — the common double-click/retry case — are fully deduplicated. The checkout page sends a per-attempt key (`crypto.randomUUID()`), rotated when cart/address/coupon changes. | `modules/orders/*` (new `orders.schema.ts`), `src/lib/api/orders.ts`, `src/components/checkout/CheckoutView.tsx` |
| M4 | Socket chat: customers can only join conversation rooms they participate in (DB-checked) and never the shop-wide broadcast room; only the shop owner joins `shop:<id>`. `send_message` derives the receiver server-side (customer → shop owner forced; seller → verified existing conversation partner only). Message length capped at 2000 chars; emits scoped to the specific conversation room. | `socket/index.ts` |
| M5 | Frontend security headers on all routes (nosniff, Referrer-Policy, X-Frame-Options DENY, Permissions-Policy, HSTS). CSP shipped as **Report-Only** (see checklist for promotion steps). `/​_next/image` hosts pinned: `res.cloudinary.com`, `lh3.googleusercontent.com`, `images.unsplash.com`, `localhost` (was `**`). | `next.config.ts` |
| M6 | Password reset and forced password change set a per-user `authz_cutoff` (Redis, 30 d TTL); refresh rejects tokens issued before the cutoff, effectively revoking all existing sessions on credential change. | `modules/auth/auth.service.ts` |
| M7 | `authLimiter` added to `/auth/refresh`, `/auth/logout`, `/auth/set-password`. Refresh cookie scoped to `Path=/api/v1/auth`. Refresh/logout reject disallowed `Origin` headers (CSRF defence for the cookie-authenticated POSTs; non-browser clients without Origin still need a valid token). | `modules/auth/auth.routes.ts`, `auth.controller.ts` |
| M8 | Redis TLS certificate verification is **on** by default (`rejectUnauthorized: true`); set env `REDIS_TLS_REJECT_UNAUTHORIZED=false` only if your provider uses a private CA. If verification fails, the app logs `Redis unavailable — using in-memory fallback…` (watch for this after deploy). | `config/redis.ts`, `config/env.ts` |
| L1 | Phone-OTP hash compared in constant time. | `utils/otp.ts`, `utils/cryptoSafe.ts` |
| L2 | Subscription webhook fails loud (503) instead of silently 200 when secret is missing. | `modules/subscriptions/subscriptions.service.ts` |
| L3 | Uploads validated by magic bytes (JPEG/PNG/WebP signature must match declared MIME) before Cloudinary upload. | `middleware/upload.ts` |
| L4 | Forgot-password normalizes email (lowercase) to match registration storage; per-email cap of 5 sends/hour (silent beyond cap; API response stays generic). | `modules/auth/auth.service.ts` |
| L5 | Google shopper login now requires `email_verified === true`. | `modules/auth/auth.service.ts` |
| L6 | `/` and `/health` no longer return `env`. Central Zod error serialization reduced to field `path`/`message` (no raw error objects). | `app.ts`, `middleware/errorHandler.ts` |
| L7 | `avatar_url` updates must be `https://` and ≤2048 chars. | `modules/users/users.service.ts` |
| L8 | `/auth/set-password` gained Zod validation + rate limiting. | `auth.routes.ts`, `auth.schema.ts` |

Additional platform touches: `Retry-After` header on 429 responses
(`middleware/rateLimiter.ts`); dependency fixes via `npm audit fix`
(frontend now 0 vulnerabilities; backend 6 remain — see Test Report).

## Configuration changes required

- **No new required environment variables.** One new *optional* variable:
  `REDIS_TLS_REJECT_UNAUTHORIZED` (backend). Leave unset (secure default).
- **Backend must have MSG91 configured in production** (`MSG91_AUTH_KEY`,
  `MSG91_TEMPLATE_ID`) — otherwise phone-OTP endpoints now correctly return
  503 instead of silently issuing log-only OTPs. If phone OTP is not used in
  production, confirm the SMTP email-OTP path is configured instead.
- **Production Redis must be a real `REDIS_URL`** (not the localhost default)
  for the distributed rate limits / login lockout / session cutoff to work
  across instances.

## Deploy notes / compatibility

- Deploy backend first (or together): new token types are opaque to the
  frontend; old access tokens (15 min) and legacy refresh tokens (≤30 d sunset)
  keep working, so no forced logout occurs. **Optional hard-revoke:** flush
  Redis `session:*` keys at deploy to force a global re-login and end the
  legacy-token sunset immediately.
- `POST /orders` now rejects previously-accepted junk (quantity >100 per line,
  >50 lines, unknown payment method, oversized address snapshot) with 400.
  The current frontend is compliant.
- Image optimizer: any **external** product/shop image URLs not on the
  allowlist will fail to render via `next/image`. All first-party uploads go
  to Cloudinary (`res.cloudinary.com`); verify no legacy products hotlink
  other hosts (see checklist SQL-free check via admin product image URLs).
- Rollback: revert the commit and redeploy. No DB schema changes were made,
  so there is no data rollback. Redis keys created by this release
  (`loginfail:*`, `authz_cutoff:*`, `otpcd:*`, `otpcount:*`, `resetreq:*`,
  `orderidem:*`, `shop:v2:*`) are harmless leftovers with TTLs.

## Known follow-ups (not in this change set)

1. **zod v4 upgrade** (backend `high` audit finding): requires code migration
   (`error.errors` → `error.issues` in `validateBody`, schema API review) +
   full regression pass. Do not `npm audit fix --force` blindly.
2. **uuid moderate** chain via `node-cron`/`googleapis`: parents pin old uuid;
   revisit when those packages release compatible updates.
3. **Access-token storage**: move from `localStorage` to an `httpOnly` cookie
   (or memory-only + silent refresh) as a planned phase with staging tests.
4. **Dedicated `OTP_SECRET`** for email-OTP HMAC key separation from `JWT_SECRET`.
5. **Explicit product column lists** in public product queries (`SELECT p.*` today;
   no sensitive columns exist, but pin before adding any).
6. **Order idempotency at DB level**: unique `(shopper_id, idempotency_key)`
   column migration to close the simultaneous-submission race.
7. **Admin MFA** and admin-action audit alerting.
