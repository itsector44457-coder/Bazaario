-- Migration 022: Seller conversion requests from shoppers
-- Shopper apne account settings se Seller account ke liye request bhej sakta hai.
-- Super Admin ko Users page par "Seller requested" badge dikhta hai aur
-- notification jati hai. Convert hone par ye timestamp clear ho jata hai.

ALTER TABLE users ADD COLUMN IF NOT EXISTS seller_requested_at TIMESTAMPTZ;
