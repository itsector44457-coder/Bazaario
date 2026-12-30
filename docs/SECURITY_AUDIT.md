# Bazaario — Security Audit

**Date:** 2026-12-30
**Scope:** Next.js frontend (`src/`, Next.js 16.5.1, App Router, React 19.3) + Express API (`Bazaario_Backend/`, Express 4.18, PostgreSQL, Redis, Socket.io, Razorpay, Cloudinary, MSG91 OTP).
**Method:** Read-only source inspection, route inventory (144 API endpoints), auth/payment/order flow tracing, `npm audit`. No production systems were tested, no data was accessed, no secret values are recorded in this document (variable names only).

## Architecture (as found)

- **Frontend:** Next.js 16.5.1 (App Router) on Vercel. No `middleware.ts`/`proxy.ts`. API base via `NEXT_PUBLIC_API_URL`. Access token (15 min JWT) in `localStorage`; refresh token in an `httpOnly` cookie set by the API.
- **Backend:** Express 4.18 API under `/api/v1/*` (17 modules). PostgreSQL via `pg` (parameterized queries throughout). Redis (ioredis) for sessions/OTP/cache/rate-limits with an in-memory fallback. JWT auth (`jsonwebtoken`), bcryptjs (cost 12), Zod schemas, helmet, CORS allowlist, Morgan/Winston logging.
- **Payments:** Razorpay (`razorpay` SDK) — order creation, client-side verify, and webhooks for both marketplace orders and seller subscriptions.
- **Uploads:** multer (memory, 5 MB) → Cloudinary; KYC documents use Cloudinary *authenticated* uploads with 5-minute signed URLs.
- **OTP:** Phone OTP via MSG91 (Redis-backed), email OTP via SMTP (DB-backed `email_otps`).
- **Deployment configs present:** frontend Vercel; backend has both `vercel.json`/`api/index.ts` (serverless) and Docker/PM2/nginx configs. Cron jobs + Socket.io imply a long-lived node process is required for full functionality.

## Verified existing controls (working — kept)

| Control | Evidence |
|---|---|
| Parameterized SQL (`$1..$n`) in all inspected queries | services across modules |
| helmet enabled; JSON body limit; `trust proxy` set once | `src/app.ts` |
| CORS strict allowlist, `*` filtered from env, credentials scoped | `src/app.ts` |
| bcrypt cost 12 for all password sets | `auth.service.ts` |
| Refresh-token rotation + server-side session store (Redis) | `auth.service.ts: generateTokenPair/refreshToken` |
| Refresh token in `httpOnly` cookie, `Secure` in prod, `SameSite=None` (prod) | `auth.controller.ts` |
| Email OTP: HMAC-signed, DB-row-locked consume, 5 attempts, 30 s cooldown, 10 min TTL, timing-safe compare | `utils/emailOtp.ts` |
| Phone OTP: crypto-random, hashed at rest, 5 attempts, 5 min TTL | `utils/otp.ts` |
| Razorpay webhook: raw-body HMAC with **webhook** secret, `pending` guard (idempotent) | `payments.service.ts`, `subscriptions.service.ts` |
| Server-side price/total recomputation; coupons validated server-side (active/expiry/min/cap) | `orders.service.ts: placeOrder` |
| Admin routes behind router-level `verifyToken('admin')`; seller routes behind `verifyToken('seller')` | `admin.routes.ts`, `seller.routes.ts` |
| Registration role enum excludes `admin` (no self-service privilege escalation) | `auth.schema.ts` |
| Google ID-token audience verification + `email_verified` (seller flow) | `auth.service.ts` |
| KYC image URLs pinned to Cloudinary host in schema | `auth.schema.ts` |
| Error handler never returns stack traces to clients | `middleware/errorHandler.ts` |
| Env validated with Zod; `JWT_SECRET` min 32 chars; placeholder-secret denylist | `config/env.ts` |
| `.env*` gitignored; only `.env.example` files tracked | `.gitignore` |
| `updateProfile` field allowlist (no mass assignment of role/status) | `users.service.ts` |

## Findings

Severity scale: Critical / High / Medium / Low / Informational. "Status" reflects the remediation applied in this change set (see `SECURITY_IMPLEMENTATION.md`).

### C1 — CRITICAL — Public shop APIs leak KYC and bank details of every shop
- **Evidence:** `shops.service.ts` `listShops` and `getShop` use `SELECT s.*, ...` on unauthenticated routes (`GET /api/v1/shops/`, `GET /api/v1/shops/:id`). The `shops` table contains `pan_number`, `aadhaar_number`, `bank_account`, `ifsc_code`, `commission_rate` (migration `002_shops.sql`). Rows are returned verbatim (and `getShop` caches them for 5 minutes). Additionally, `listShops` accepts a client-supplied `status` query parameter, so `?status=pending` enumerates not-yet-approved shops as well.
- **Preconditions:** None — anyone on the internet.
- **Impact:** Mass disclosure of Aadhaar numbers, PANs and bank account/IFSC of all registered shopkeepers → identity theft, financial fraud, severe privacy/regulatory exposure (DPDP Act).
- **Status:** **Fixed** — explicit public column allowlist (KYC/bank/commission fields excluded) and server-forced `status='approved'` on the public list.

### H1 — HIGH — Refresh token accepted as access token (token-type confusion)
- **Evidence:** `utils/jwt.ts` signs access and refresh tokens with the same secret and identical claim shape (no `type` claim). `verifyToken` accepts any valid JWT, so the 30-day refresh token works directly as a `Bearer` access token — bypassing the server-side session store entirely (a rotated-out/stolen refresh token keeps working until its 30-day expiry).
- **Impact:** Refresh-token theft (e.g. via cookie leak) gives full API access for up to 30 days, defeating rotation/revocation.
- **Status:** **Fixed** — tokens now carry a `type` claim (`access`/`refresh`); verification enforces it. Legacy typeless tokens are accepted only during a documented ≤30-day sunset, after which they expire naturally (see Implementation doc).

### H2 — HIGH — Refresh flow never re-checks account state; expired tokens accepted via fallback
- **Evidence:** `auth.service.ts: refreshToken()` issues new tokens from the *stored* payload without checking `users.is_active` or the user's current role, and on JWT verification failure falls back to the stored payload (accepting expired tokens if a Redis session lingers).
- **Impact:** Suspended (`is_active=false`) or demoted users keep refreshing indefinitely; admin suspension is ineffective against active sessions.
- **Status:** **Fixed** — refresh now requires a valid refresh-type JWT, then re-loads role/`is_active` from PostgreSQL and issues tokens with the *current* role; inactive/missing users are rejected and their session deleted.

### H3 — HIGH — No per-account login throttling; timing/account-state oracles
- **Evidence:** Login is limited only per-IP (30/min via `authLimiter`). There is no per-account failure counter or lockout, so distributed credential stuffing against a single account is unbounded. `login()` returns before any bcrypt compare when the account doesn't exist (timing oracle), and checks `is_active` before the password (distinct `ACCOUNT_BANNED` oracle for guessing whether an account exists/is banned).
- **Status:** **Fixed** — Redis-backed per-identifier failure counter (lockout window after repeated failures, generic responses, reset on success), constant-work dummy bcrypt compare for unknown accounts, password verified before account-state disclosure.

### M1 — MEDIUM — Phone OTP logged in plaintext in production; no per-phone send controls
- **Evidence:** `utils/otp.ts` logs `[DEV] OTP for <phone>: <otp>` whenever MSG91 is not configured, in **any** `NODE_ENV`. There is also no per-phone cooldown/daily cap — OTP sending is bounded only by the per-IP route limiter.
- **Impact:** Anyone with production log access can harvest live OTPs; attackers can SMS-bomb victims / burn MSG91 credits.
- **Status:** **Fixed** — plaintext OTP logging restricted to `development`; production without MSG91 fails closed (503). Added 30 s per-phone cooldown + hourly cap.

### M2 — MEDIUM — Razorpay verification hardening gaps
- **Evidence (orders):** `verifyPayment` compares signatures with `!==` (timing), is not bound to the paying user (any shopper token with a valid payment triple can trigger it), and updates `status='confirmed'` unconditionally — a cancelled order could be resurrected to paid/confirmed. Webhook doesn't assert the captured amount equals the order total.
- **Evidence (subscriptions):** same timing compare; update lacks a `status='pending'` guard; webhook silently returns HTTP 200 when the webhook secret is unconfigured (events silently lost).
- **Status:** **Fixed** — timing-safe compares everywhere (`utils/cryptoSafe.ts`), user-binding + `pending` guard on order verify, amount/currency assertion in the orders webhook, `pending` guard in subscription verify, fail-loud 503 in subscription webhook when unconfigured.

### M3 — MEDIUM — Order placement: input validation, stock race, no idempotency
- **Evidence:** `POST /orders` passes raw `req.body` to the service (no Zod schema): `payment_method` unvalidated, `quantity` unbounded, `address_snapshot` arbitrary JSON (up to the 10 MB body limit). Stock is checked with a plain SELECT then decremented with `GREATEST(0, ...)` — concurrent checkouts can oversell. No idempotency key: double-submit/retry creates duplicate orders and double stock decrements.
- **Status:** **Fixed** — Zod schema for order placement (method enum, item/quantity bounds, snapshot size cap, optional idempotency key), duplicate-item aggregation, `SELECT … FOR UPDATE` with deterministic lock ordering, Redis-backed idempotency replay (header `Idempotency-Key`).

### M4 — MEDIUM — Socket chat room authorization missing
- **Evidence:** `socket/index.ts`: any authenticated user can `join_conversation` for **any** shop and receives the `shop:<id>` room broadcast — i.e. other customers' messages to that shop. `send_message` trusts a client-supplied `receiverId`.
- **Impact:** Eavesdropping on buyer↔seller chats; message injection to arbitrary users.
- **Status:** **Fixed** — room joins require shop ownership or an existing conversation with that shop; customers only join their own conversation room; receiver is derived server-side (shop owner for customers; verified conversation partner for sellers); message length capped.

### M5 — MEDIUM — Missing frontend security headers; open-ended image optimizer
- **Evidence:** `next.config.ts` sets only `poweredByHeader: false` — no `X-Content-Type-Options`, frame policy, Referrer-Policy, Permissions-Policy, HSTS, or CSP. `images.remotePatterns` allows **any** HTTPS hostname (`hostname: '**'`), turning `/​_next/image` into an open fetch proxy ( bandwidth/SSRF-adjacent abuse).
- **Status:** **Fixed** — full security-header set via `headers()`; CSP shipped in `Report-Only` mode first (covers Razorpay/Google origins); image hosts pinned to an allowlist (Cloudinary, Google avatars, Unsplash demo imagery, localhost).

### M6 — MEDIUM — Password reset does not revoke existing sessions
- **Evidence:** `resetPassword()` and `setPasswordAfterApproval()` update the password but outstanding refresh sessions (Redis `session:*`) remain valid for up to 30 days.
- **Impact:** An attacker holding a session survives the victim's password reset — defeats the primary account-recovery control.
- **Status:** **Fixed** — per-user `authz_cutoff` timestamp in Redis; refresh rejects tokens issued before the cutoff. Applied on password reset and forced password change.

### M7 — MEDIUM — Cookie-authenticated endpoints lack CSRF/rate-limit hardening
- **Evidence:** `POST /auth/refresh` and `POST /auth/logout` have no rate limiter and (with prod `SameSite=None`) are cross-site POSTable — enabling forced-rotation/logout CSRF. Refresh cookie scope is the whole API (`Path=/`).
- **Status:** **Fixed** — `authLimiter` on refresh/logout/set-password; Origin allowlist check on refresh/logout when an `Origin` header is present; cookie scoped to `Path=/api/v1/auth`.

### M8 — MEDIUM — Redis TLS certificate verification disabled
- **Evidence:** `config/redis.ts` sets `tls: { rejectUnauthorized: false }` for `rediss://` URLs.
- **Impact:** A network attacker/MITM can impersonate Redis (defeats transport confidentiality for sessions/OTPs/rate-limit keys on that hop).
- **Status:** **Fixed** — verification on by default; override via `REDIS_TLS_REJECT_UNAUTHORIZED=false` only if a provider genuinely uses a private CA (documented in checklist).

### L1 — LOW — Timing-unsafe hash compare in phone OTP verify
- **Status:** Fixed (shared timing-safe helper).

### L2 — LOW — Subscriptions webhook fails open (silent 200) when secret unset
- **Status:** Fixed (503 fail-loud; Razorpay retries after configuration).

### L3 — LOW — Upload type validation trusted client `mimetype` only
- **Evidence:** multer `fileFilter` checks the multipart-declared MIME type; content bytes were never inspected before Cloudinary upload.
- **Status:** Fixed — magic-byte sniffing (JPEG/PNG/WebP) must match the declared type before upload.

### L4 — LOW — Password-reset email handling gaps
- **Evidence:** `forgotPassword()` queries `WHERE email = $1` without lower-casing (registration stores lowercase → resets can silently fail for mixed-case input) and has no per-email send cap (reset-mail bombing within IP limits).
- **Status:** Fixed — normalized lookup + per-email hourly cap (silent skip beyond cap; response stays generic).

### L5 — LOW — Google shopper login didn't assert `email_verified`
- **Evidence:** `googleLogin()` (shopper path) didn't check `payload.email_verified`; the seller-document flow did.
- **Status:** Fixed.

### L6 — LOW — Information disclosure niceties
- **Evidence:** `/` and `/health` return `env: NODE_ENV`; central error handler serialized the raw Zod error object (`details: err`); CORS rejection reflects the caller's origin in the error message.
- **Status:** Fixed for health endpoints and Zod details (sanitized `path`/`message` issues only). CORS origin reflection kept (needed for operability; origin is attacker-supplied, not sensitive).

### L7 — LOW — `avatar_url` accepted as arbitrary string
- **Status:** Fixed — must be an `https://` URL ≤ 2048 chars.

### L8 — LOW — `/auth/set-password` unvalidated + unlimited
- **Evidence:** Route had `verifyToken()` but no schema and no rate limiter; body fields were cast unchecked.
- **Status:** Fixed (Zod schema + limiter).

## Informational / accepted risks (documented, with roadmap)

1. **Access token in `localStorage` (15 min).** Refresh token is already `httpOnly`. Residual risk: any future XSS can steal the 15-minute access token. `dangerouslySetInnerHTML` exists only in `InvoiceModal` (constant CSS string) and `JsonLd` (already escapes `<`). Roadmap: move access token to a short-lived `httpOnly` cookie or in-memory-only storage; requires coordinated frontend+backend change and staging validation — not forced in this pass.
2. **Products public queries use `SELECT p.*`.** No sensitive columns exist on `products` today (verified against migrations). Recommendation: switch to explicit column lists before adding any internal/cost fields.
3. **`JWT_SECRET` reused as email-OTP HMAC key.** Acceptable today; recommend a dedicated `OTP_SECRET` for key separation.
4. **Dev-only fixed OTP `123456`** exists when `NODE_ENV=development` **and** MSG91 unconfigured. Acceptable in local dev; production/staging must never run `NODE_ENV=development` (checklist item).
5. **In-memory fallback when Redis is unavailable** (by design in `config/redis.ts`): on multi-instance serverless, limits/sessions become per-instance. Production should run a managed `REDIS_URL`; the app logs a warning when falling back.
6. **Subscription payment verify not user-bound.** The Razorpay signature ties the payment to the subscription order, so forgery isn't possible without paying; the `pending` guard now prevents replays. Binding to the seller is a cheap future tightening.
7. **Access tokens remain valid ≤15 min after logout** (stateless JWT) — standard tradeoff; refresh revocation is immediate.

## Dependency audit summary

- **Frontend (`npm audit`):** 11 vulnerabilities (8 moderate, 2 high, 1 critical) — notably `ws` (high, via socket.io-client chain) and `semver`. Non-breaking fixes applied with `npm audit fix`.
- **Backend (`npm audit`):** 10 vulnerabilities (6 moderate, 4 high). The `zod` high (GHSA-mrhx-c7xc-m3w5) is only fixed by the breaking v4 upgrade — **not** force-upgraded; tracked as follow-up (see Implementation doc).
