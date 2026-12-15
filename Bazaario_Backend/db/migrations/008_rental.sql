-- Migration 008: rental tables

CREATE TABLE IF NOT EXISTS rental_items (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id        UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name           VARCHAR(255) NOT NULL,
  description    TEXT,
  price_per_day  DECIMAL(12,2) NOT NULL,
  deposit        DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  images         TEXT[] NOT NULL DEFAULT '{}',
  available_from DATE,
  available_to   DATE,
  is_active      BOOLEAN NOT NULL DEFAULT true,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rental_items_shop_id ON rental_items(shop_id);

CREATE TABLE IF NOT EXISTS rental_cart (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rental_item_id UUID NOT NULL REFERENCES rental_items(id) ON DELETE CASCADE,
  days           INT NOT NULL DEFAULT 1,
  quantity       INT NOT NULL DEFAULT 1,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, rental_item_id)
);

CREATE TABLE IF NOT EXISTS rental_orders (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rental_item_id UUID NOT NULL REFERENCES rental_items(id),
  days           INT NOT NULL,
  total          DECIMAL(12,2) NOT NULL,
  deposit        DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  status         VARCHAR(30) NOT NULL DEFAULT 'placed',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rental_orders_user_id ON rental_orders(user_id);
