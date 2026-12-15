-- Migration 004: orders + order_items tables

CREATE TYPE order_status AS ENUM (
  'placed', 'confirmed', 'packed', 'shipped',
  'out_for_delivery', 'delivered', 'cancelled'
);

CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'failed', 'refunded');

CREATE TABLE IF NOT EXISTS orders (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shopper_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status             order_status NOT NULL DEFAULT 'placed',
  subtotal           DECIMAL(12,2) NOT NULL,
  discount           DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  delivery_charge    DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  total              DECIMAL(12,2) NOT NULL,
  payment_method     VARCHAR(50) NOT NULL DEFAULT 'cod',
  payment_status     payment_status NOT NULL DEFAULT 'pending',
  razorpay_order_id  TEXT,
  address_snapshot   JSONB,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_shopper_id ON orders(shopper_id);
CREATE INDEX IF NOT EXISTS idx_orders_status     ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id   UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id),
  shop_id    UUID NOT NULL REFERENCES shops(id),
  name       VARCHAR(255) NOT NULL,
  price      DECIMAL(12,2) NOT NULL,
  quantity   INT NOT NULL DEFAULT 1,
  image_url  TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_shop_id  ON order_items(shop_id);

-- Payouts table
CREATE TABLE IF NOT EXISTS payouts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id      UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  amount       DECIMAL(12,2) NOT NULL,
  commission   DECIMAL(12,2) NOT NULL,
  net          DECIMAL(12,2) NOT NULL,
  status       VARCHAR(20) NOT NULL DEFAULT 'pending',
  processed_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payouts_shop_id ON payouts(shop_id);
CREATE INDEX IF NOT EXISTS idx_payouts_status  ON payouts(status);

-- Payout <-> order mapping (prevent double payout)
CREATE TABLE IF NOT EXISTS payout_order_map (
  payout_id  UUID NOT NULL REFERENCES payouts(id) ON DELETE CASCADE,
  order_id   UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  PRIMARY KEY (payout_id, order_id)
);
