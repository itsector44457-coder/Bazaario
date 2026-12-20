-- Migration 015: Super-admin managed storefront startup popup, Deals of the Day, and "Your marketplace, made local" showcase

CREATE TABLE IF NOT EXISTS storefront_settings (
  key        VARCHAR(64) PRIMARY KEY,
  value      JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS is_deal           BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS deal_priority     INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_showcase       BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS showcase_priority INT NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_products_is_deal     ON products (is_deal, deal_priority DESC);
CREATE INDEX IF NOT EXISTS idx_products_is_showcase ON products (is_showcase, showcase_priority DESC);

INSERT INTO storefront_settings (key, value)
VALUES
  (
    'startup_popup',
    '{
      "enabled": false,
      "badge": "Special Offer",
      "title": "Welcome to Bazaario",
      "message": "Shop verified local stores near you with fast doorstep delivery and fresh daily deals.",
      "image_url": "",
      "cta_label": "Explore Deals",
      "cta_url": "/deals",
      "frequency": "once_per_session",
      "delay_ms": 800
    }'::jsonb
  ),
  (
    'deals_config',
    '{
      "mode": "auto",
      "badge": "Flash Neighborhood Deals",
      "title": "Deals of the Day",
      "subtitle": "Limited-time offers from local shops — direct from store inventory."
    }'::jsonb
  ),
  (
    'marketplace_showcase',
    '{
      "mode": "auto",
      "badge": "The Bazaario edit",
      "title_line_1": "Your marketplace,",
      "title_line_2": "made local.",
      "description": "Discover standout finds from neighborhood shops and bring more of your city home.",
      "cta_label": "Explore the marketplace",
      "cta_url": "/local"
    }'::jsonb
  )
ON CONFLICT (key) DO NOTHING;
