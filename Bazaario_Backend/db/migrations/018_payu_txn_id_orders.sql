-- Migration 018: add Razorpay columns to seller_subscriptions
ALTER TABLE seller_subscriptions
  ADD COLUMN IF NOT EXISTS razorpay_order_id   TEXT,
  ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT,
  ADD COLUMN IF NOT EXISTS razorpay_signature  TEXT;

-- Remove old PayU columns (safe — payu_txn_id was UNIQUE constraint, rename to avoid conflicts)
ALTER TABLE seller_subscriptions
  ALTER COLUMN payu_txn_id DROP NOT NULL;
