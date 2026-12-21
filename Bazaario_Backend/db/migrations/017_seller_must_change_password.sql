-- Migration 017: seller temp password flow
-- Tracks whether a seller must change their password on next login (after shop approval)

ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT false;
