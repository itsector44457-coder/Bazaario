# Bazaario — Security Cost Estimate

**Date:** 2026-12-30

> **Honesty note:** plan costs for your accounts cannot be read from the
> repository. Below is (a) what the codebase proves you already run, (b)
> where to verify each current bill, and (c) indicative market pricing for
> anything optional. All figures are **indicative — verify current vendor
> pricing/dashboards before budgeting**. Nothing in the security release
> itself requires paid services: every code fix is free.

## Already in use (detected from the repo)

| Service | Evidence in repo | Cost driver | Where to verify your plan |
|---|---|---|---|
| Vercel (frontend) | `vercel.json` patterns, deployment docs | seats, bandwidth, build minutes, function invocations | Vercel Dashboard → Settings → Billing |
| Backend host (Express API) | Docker/PM2/nginx configs + a `vercel.json` serverless variant — confirm which one actually serves traffic | VM/container size, uptime | Your host's billing page |
| PostgreSQL (Neon) | `@neon/config`, `neon.ts`, `pg` driver | storage, compute hours, PITR retention | Neon Console → Billing |
| Redis | `ioredis`, `REDIS_URL` | memory/eviction tier, persistence | Redis provider's billing page |
| Cloudinary (images/KYC docs) | `cloudinary` SDK | stored assets, transformations, bandwidth | Cloudinary Console → Settings → Usage |
| Razorpay (payments + subscriptions) | `razorpay` SDK, webhooks | per-transaction fee on successful payments (standard domestic cards/UPI pricing is typically around 2% + GST — **confirm in your Razorpay agreement**), possible activation/annual charges | Razorpay Dashboard → Payments / Billing |
| MSG91 (phone OTP SMS) | `utils/otp.ts` | per-SMS credit packs; DLT template costs if applicable | MSG91 panel → Wallet |
| SMTP (Hostinger Mail presets in code) | `smtp.hostinger.com` defaults | mailbox plan | Hostinger panel |
| Google OAuth | `@react-oauth/google`, `googleapis` | Free for standard OAuth | — |

## Cost impact of this security release

- **New paid services required: none.** Rate limiting reuses your existing
  Redis; signature verification uses Node `crypto`; headers/CSP are config.
- **Possible small usage effects:**
  - Phone-OTP cooldowns/caps (30 s between sends, 5/hour/number) *reduce*
    MSG91 spend and SMS-bombing losses.
  - Login throttling reduces abuse-driven API/DB load slightly.
  - `npm audit fix` updated lockfiles only; no runtime cost change.
- **One-time effort:** the staging smoke tests and dashboard steps in
  `SECURITY_DEPLOYMENT_CHECKLIST.md` are operator time, not vendor cost.

## Optional hardening services (only if you choose them)

| Option | Purpose | Indicative cost posture |
|---|---|---|
| Managed Redis guarantee (if your current Redis is self-hosted/local) | Makes rate limits, lockout, session revocation work across instances/restarts | Managed tiers commonly have a free entry level (e.g. Upstash free tier) then usage-based pricing — vendor quote needed for your volume |
| Vercel Firewall / Bot Protection upgrades | Edge WAF + bot challenges in front of the frontend | Vercel plan-dependent (some features Pro+); verify in Vercel billing |
| Error & security monitoring (e.g. Sentry) | Centralized errors, release health, alerting | Free tiers exist; paid tiers scale by events — vendor quote |
| Uptime/latency monitoring (e.g. Better Stack / UptimeRobot free tiers) | Detects API/webhook outages early | Free tiers commonly sufficient at this scale |
| Secret scanning in CI (e.g. GitHub secret scanning / gitleaks in CI) | Prevents committing credentials | GitHub built-in scanning is included for public repos / Advanced Security for private — verify plan |
| Passwordless/stronger auth vendor (Auth0/Clerk/etc.) | Replace hand-rolled auth | Per-MAU pricing — **not recommended now**; current auth after hardening is sound, avoid migration cost/risk |
| WAF/CDN in front of API (e.g. Cloudflare free tier) | Extra edge filtering, DDoS absorption | Free tier exists; paid tiers vendor-quoted |

## Items requiring your confirmation (cost-relevant unknowns)

1. Which backend deployment is live (VPS/PM2 vs serverless) and its monthly cost.
2. Neon plan + whether PITR window is paid-tier.
3. Razorpay agreement rate (standard vs negotiated) — this is your largest
   variable cost at scale.
4. MSG91 credit balance burn rate (OTP volume/day) — the new hourly cap
   protects this number.
5. Cloudinary storage/bandwidth usage vs tier limits (KYC document images).

## Bottom line

- **Security release itself: ₹0 in new vendor spend.**
- Budget risks to watch are existing variable costs: Razorpay percentage on
  GMV, MSG91 SMS volume, and any overage on Vercel/Neon/Cloudinary tiers.
- Everything optional above should be bought only against a measured need
  (traffic incidents, compliance demand), not pre-emptively.
