-- Migration 011: category taxonomy — platform categories + seller-owned subcategories
--
-- Model:
--   Platform category : parent_id IS NULL, owner_id IS NULL, created_by 'admin'   (admin-managed only)
--   Seller subcategory: parent_id -> platform category, owner_id = seller user    (seller-managed)

ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS parent_id   UUID REFERENCES categories(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS owner_id    UUID REFERENCES users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS is_active   BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS created_by  VARCHAR(20) NOT NULL DEFAULT 'admin';

CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_owner_id  ON categories(owner_id);

-- Subcategory slugs stay globally unique via the existing categories.slug UNIQUE constraint.
-- Seller subcategory slugs are namespaced as "<parent-slug>-<name>" with numeric suffix on clash.
