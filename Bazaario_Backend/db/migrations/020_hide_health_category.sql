-- Migration 020: Hide Health/Pharmacy category from public storefront
-- (soft-disable — data preserved, can be re-enabled later)
UPDATE categories
SET is_active = false
WHERE slug IN ('health', 'pharmacy', 'pharmacy-beauty')
  AND parent_id IS NULL;
