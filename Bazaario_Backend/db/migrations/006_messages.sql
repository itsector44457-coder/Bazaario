-- Migration 006: messages table

CREATE TABLE IF NOT EXISTS messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  shop_id     UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  is_read     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_sender_shop   ON messages(sender_id, shop_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver_shop ON messages(receiver_id, shop_id);
CREATE INDEX IF NOT EXISTS idx_messages_shop_id       ON messages(shop_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at    ON messages(created_at DESC);
