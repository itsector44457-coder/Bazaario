# Bazaario — Security Test Report

**Date:** 2026-12-30 · **Environment:** sandbox checkout of this repository.
No production system was contacted, no live database/Redis/Razorpay/MSG91/
SMTP was used, and no real transactions, emails, or SMS were sent.

## Automated tests added and run

New suite: `Bazaario_Backend/test/security.test.ts` (Node's built-in test
runner — no new dependencies). Run via `npm test` in `Bazaario_Backend/`
(the script sets dummy env values only; no database is contacted).

```
# tests 12
# pass 12
# fail 0
```

| # | Test | Result |
|---|---|---|
| 1 | `timingSafeEqualHex` matches identical HMAC hex digests | PASS |
| 2 | `timingSafeEqualHex` rejects different digests | PASS |
| 3 | `timingSafeEqualHex` rejects different lengths without throwing | PASS |
| 4 | Access token verifies as access, rejected as refresh | PASS |
| 5 | Refresh token rejected as bearer access token (C1/H1 regression) | PASS |
| 6 | Legacy typeless token accepted by both verifiers (documented sunset) | PASS |
| 7 | Forged token (wrong secret) rejected by both verifiers | PASS |
| 8 | Orders webhook rejects invalid HMAC signature | PASS |
| 9 | Orders webhook rejects missing signature | PASS |
| 10 | Orders webhook accepts valid signature for unhandled events (no DB hit) | PASS |
| 11 | Subscriptions webhook rejects invalid HMAC signature | PASS |
| 12 | Subscriptions webhook accepts valid signature for unhandled events (no DB hit) | PASS |

## Static verification (all run, all green)

| Check | Command | Result |
|---|---|---|
| Backend typecheck | `cd Bazaario_Backend && npx tsc --noEmit` | PASS (clean after every batch) |
| Frontend lint (touched files) | `npx eslint CheckoutView.tsx orders.ts InvoiceModal.tsx types.ts` | PASS (1 pre-existing `Loader2` unused warning in CheckoutView, untouched) |
| Frontend typecheck (touched files) | `npx tsc --noEmit` filtered | PASS (only pre-existing repo errors elsewhere: `layout.tsx` Geist typing, PNG module declarations — unchanged by this work) |
| Frontend production build | `npm run build` (with sandbox-only Geist font stub, restored byte-identical afterwards) | PASS — compiled + 108 routes generated |
| Backend unit tests | `npm test` (above) | PASS 12/12 |

## Dependency audit

| Package set | Before | After `npm audit fix` (non-breaking) |
|---|---|---|
| Frontend | 11 vulns (8 moderate, 2 high, 1 critical — incl. `ws` high via socket.io chain) | **0 vulnerabilities** |
| Backend | 10 vulns (6 moderate, 4 high) | 6 remain: `zod` **high** (fix requires breaking v4 upgrade — deferred with migration plan), `uuid` moderate chain via `node-cron`/`googleapis` (parents pin vulnerable uuid; revisit on parent updates) |

Only `package-lock.json` files changed during audit remediation; no
`package.json` dependency ranges were altered by the audit fix.

## Manual / code-inspection verification performed

- Route inventory: all 144 API endpoints mapped; auth guards verified per
  module (admin/seller router-level guards, per-route `verifyToken` elsewhere).
- SQL review: parameterized queries confirmed in inspected services; the two
  public `SELECT s.*` shop queries (C1) replaced and re-grepped clean.
- Cache-key sweep: all `shop:` cache invalidators moved to the v2 key;
  socket room names (`shop:<id>`) intentionally untouched.
- Diff review for accidental secret exposure: no `.env` values, tokens, or
  credentials in the change set (variable names only). `src/app/layout.tsx`
  verified byte-identical to HEAD after the build stub (`git status` clean).
- Frontend `dangerouslySetInnerHTML` sites reviewed: constant invoice CSS
  string; JSON-LD already escapes `<`.

## Not tested here (explicit limitations)

The sandbox has no PostgreSQL, Redis, Razorpay, MSG91, or SMTP. The
following behaviors are **verified by code inspection + typecheck only** and
must be smoke-tested on staging before production (script in
`SECURITY_DEPLOYMENT_CHECKLIST.md` §4):

- Login failure counter/lockout and dummy-compare timing (needs Redis).
- Refresh DB re-check + `authz_cutoff` session revocation (needs DB + Redis).
- `placeOrder` row locking, aggregation, and idempotency under concurrency.
- Webhook amount-assertion path that reads the order row (needs DB); only
  the signature/event-filter paths are unit-tested.
- Phone OTP send flow against MSG91 (cooldown/cap counters need Redis).
- Socket room authorization against a live Socket.io server + two clients.
- CSP report-only header presence in real browser traffic.
- End-to-end checkout with Razorpay **test** keys (never live keys in tests).

## Residual risks after this change set

See `SECURITY_AUDIT.md` "Informational / accepted risks" and the follow-up
list in `SECURITY_IMPLEMENTATION.md`. Headlines: access token still in
`localStorage` (15 min TTL; XSS would expose it — no XSS sinks found);
`zod` high pending v4 migration; `uuid` chain pending parent updates;
idempotency simultaneous-submission race (needs DB unique constraint);
products `SELECT p.*` (no sensitive columns today); admin MFA not yet
available. None of these block this release; all are tracked.
