-- Migration 003: products table

CREATE TABLE IF NOT EXISTS products (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id        UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name           VARCHAR(255) NOT NULL,
  description    TEXT,
  price          DECIMAL(12,2) NOT NULL,
  original_price DECIMAL(12,2),
  category_id    UUID REFERENCES categories(id),
  rating         DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  reviews_count  INT NOT NULL DEFAULT 0,
  in_stock       BOOLEAN NOT NULL DEFAULT true,
  stock_count    INT NOT NULL DEFAULT 0,
  images         TEXT[] NOT NULL DEFAULT '{}',
  features       TEXT[] NOT NULL DEFAULT '{}',
  tag            VARCHAR(50),
  is_active      BOOLEAN NOT NULL DEFAULT true,
  is_flagged     BOOLEAN NOT NULL DEFAULT false,
  search_vector  TSVECTOR,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Full-text search index
CREATE INDEX IF NOT EXISTS idx_products_search_vector ON products USING GIN(search_vector);
CREATE INDEX IF NOT EXISTS idx_products_shop_id       ON products(shop_id);
CREATE INDEX IF NOT EXISTS idx_products_category_id   ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_is_active     ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_price         ON products(price);
CREATE INDEX IF NOT EXISTS idx_products_rating        ON products(rating DESC);

-- Auto-update search_vector on insert/update
CREATE OR REPLACE FUNCTION products_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    to_tsvector('english', COALESCE(NEW.name, '')) ||
    to_tsvector('english', COALESCE(NEW.description, ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS products_search_vector_trigger ON products;
CREATE TRIGGER products_search_vector_trigger
  BEFORE INSERT OR UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION products_search_vector_update();
