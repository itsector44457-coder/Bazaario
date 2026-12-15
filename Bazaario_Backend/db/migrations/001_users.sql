-- Migration 001: users table

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE user_role AS ENUM ('shopper', 'seller', 'admin');

CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone         VARCHAR(15) UNIQUE,
  email         VARCHAR(255) UNIQUE,
  name          VARCHAR(255),
  role          user_role NOT NULL DEFAULT 'shopper',
  password_hash TEXT,
  google_id     TEXT UNIQUE,
  avatar_url    TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
CREATE INDEX IF NOT EXISTS idx_users_role  ON users(role);

-- User addresses
CREATE TABLE IF NOT EXISTS user_addresses (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label        VARCHAR(50) NOT NULL DEFAULT 'Home',
  address_line TEXT NOT NULL,
  city         VARCHAR(100) NOT NULL,
  pincode      VARCHAR(10) NOT NULL,
  lat          DECIMAL(9,6),
  lng          DECIMAL(9,6),
  is_default   BOOLEAN NOT NULL DEFAULT false,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_addresses_user_id ON user_addresses(user_id);
