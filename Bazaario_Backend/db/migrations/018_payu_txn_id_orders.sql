-- Migration 018: add payu_txn_id to orders for PayU checkout

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS payu_txn_id TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_payu_txn_id ON orders(payu_txn_id);
