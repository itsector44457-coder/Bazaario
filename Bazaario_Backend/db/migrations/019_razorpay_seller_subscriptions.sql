-- Migration 019: add Razorpay columns to seller_subscriptions
-- (018 was previously recorded with PayU content and may be skipped by the runner;
--  this re-applies the Razorpay columns idempotently via ADD COLUMN IF NOT EXISTS)
ALTER TABLE seller_subscriptions
  ADD COLUMN IF NOT EXISTS razorpay_order_id   TEXT,
  ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT,
  ADD COLUMN IF NOT EXISTS razorpay_signature  TEXT;

-- legacy PayU column is no longer used by the app; keep it nullable for old rows
ALTER TABLE seller_subscriptions
  ALTER COLUMN payu_txn_id DROP NOT NULL;