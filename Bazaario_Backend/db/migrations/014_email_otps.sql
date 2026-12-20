-- Migration 014: email verification columns + PostgreSQL-backed email OTPs
-- Stored in Postgres so OTP verification works reliably across stateless Vercel serverless instances.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS email_verified    BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;

UPDATE users
SET email_verified = true,
    email_verified_at = COALESCE(email_verified_at, created_at)
WHERE google_id IS NOT NULL
  AND email_verified = false;

CREATE TABLE IF NOT EXISTS email_otps (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email       VARCHAR(255) NOT NULL,
  purpose     VARCHAR(20) NOT NULL CHECK (purpose IN ('signup', 'login')),
  role        user_role NOT NULL,
  otp_hash    VARCHAR(64) NOT NULL,
  attempts    SMALLINT NOT NULL DEFAULT 0,
  expires_at  TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_otps_lookup
  ON email_otps (LOWER(email), purpose, role, created_at DESC)
  WHERE consumed_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_email_otps_expires_at
  ON email_otps (expires_at);
