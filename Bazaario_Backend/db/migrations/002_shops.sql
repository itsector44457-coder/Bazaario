-- Migration 002: categories + shops tables

CREATE TYPE shop_status AS ENUM ('pending', 'approved', 'rejected', 'suspended');

CREATE TABLE IF NOT EXISTS categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(100) NOT NULL,
  slug        VARCHAR(100) NOT NULL UNIQUE,
  icon_name   VARCHAR(100) NOT NULL DEFAULT 'tag',
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shops (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name            VARCHAR(255) NOT NULL,
  category_id     UUID REFERENCES categories(id),
  phone           VARCHAR(15),
  address         TEXT,
  city            VARCHAR(100),
  pincode         VARCHAR(10),
  lat             DECIMAL(9,6),
  lng             DECIMAL(9,6),
  open_time       TIME,
  close_time      TIME,
  has_delivery    BOOLEAN NOT NULL DEFAULT true,
  has_pickup      BOOLEAN NOT NULL DEFAULT true,
  photo_url       TEXT,
  gstin           VARCHAR(20),
  pan_number      VARCHAR(15),
  aadhaar_number  VARCHAR(20),
  bank_account    VARCHAR(30),
  ifsc_code       VARCHAR(15),
  status          shop_status NOT NULL DEFAULT 'pending',
  commission_rate DECIMAL(4,2) NOT NULL DEFAULT 7.70,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shops_owner_id    ON shops(owner_id);
CREATE INDEX IF NOT EXISTS idx_shops_status      ON shops(status);
CREATE INDEX IF NOT EXISTS idx_shops_category_id ON shops(category_id);
CREATE INDEX IF NOT EXISTS idx_shops_city        ON shops(city);

-- KYC documents
CREATE TABLE IF NOT EXISTS kyc_documents (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id    UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  doc_type   VARCHAR(50) NOT NULL,
  file_url   TEXT NOT NULL,
  status     VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(shop_id, doc_type)
);

-- Reviews
CREATE TABLE IF NOT EXISTS reviews (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  shop_id    UUID REFERENCES shops(id) ON DELETE CASCADE,
  product_id UUID,
  rating     SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_shop_id ON reviews(shop_id);
