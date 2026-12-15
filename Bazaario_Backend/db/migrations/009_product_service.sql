-- Migration 009: Full product service fields, wishlists, coupons & shop metrics

ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS rating         DECIMAL(3,2) NOT NULL DEFAULT 4.60,
  ADD COLUMN IF NOT EXISTS reviews_count  INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS description    TEXT,
  ADD COLUMN IF NOT EXISTS distance_label VARCHAR(40) DEFAULT '1.2 km';

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS sku             VARCHAR(64),
  ADD COLUMN IF NOT EXISTS brand           VARCHAR(120),
  ADD COLUMN IF NOT EXISTS status          VARCHAR(32) NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS variants        JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS specs           JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS fulfillment     JSONB NOT NULL DEFAULT '{"homeDelivery":true,"storePickup":true,"cod":true,"returns":true}'::jsonb,
  ADD COLUMN IF NOT EXISTS is_featured     BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS deal_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS delivery_eta    VARCHAR(40) DEFAULT '30-45 mins';

CREATE INDEX IF NOT EXISTS idx_products_status      ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_is_featured ON products(is_featured);

ALTER TABLE reviews
  ADD COLUMN IF NOT EXISTS title                VARCHAR(255),
  ADD COLUMN IF NOT EXISTS is_verified_purchase BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON reviews(product_id);

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(40);

CREATE TABLE IF NOT EXISTS wishlists (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_wishlists_user_id ON wishlists(user_id);

CREATE TABLE IF NOT EXISTS coupons (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code           VARCHAR(40) NOT NULL UNIQUE,
  title          VARCHAR(255) NOT NULL,
  discount_type  VARCHAR(20) NOT NULL DEFAULT 'percent',
  discount_value DECIMAL(10,2) NOT NULL,
  min_order      DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  max_discount   DECIMAL(10,2),
  shop_id        UUID REFERENCES shops(id) ON DELETE CASCADE,
  is_active      BOOLEAN NOT NULL DEFAULT true,
  expires_at     TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons(code);
