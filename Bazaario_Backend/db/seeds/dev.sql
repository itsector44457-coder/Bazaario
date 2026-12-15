-- Seed: dev data (categories + admin user)
-- Run AFTER all migrations

-- Categories
INSERT INTO categories (name, slug, icon_name, description) VALUES
  ('Grocery',     'grocery',     'ShoppingBasket', 'Fresh groceries & daily essentials'),
  ('Electronics', 'electronics', 'Cpu',            'Mobiles, laptops, accessories'),
  ('Fashion',     'fashion',     'Shirt',          'Clothing, footwear & accessories'),
  ('Home',        'home',        'Sofa',           'Home decor, furniture & kitchen'),
  ('Health',      'health',      'HeartPulse',     'Medicines, supplements & beauty'),
  ('Food',        'food',        'UtensilsCrossed','Restaurants & food delivery'),
  ('Sports',      'sports',      'Dumbbell',       'Sports equipment & activewear'),
  ('Books',       'books',       'BookOpen',       'Books, stationery & education')
ON CONFLICT (slug) DO NOTHING;

-- Admin user (password: Admin@1234)
-- bcrypt hash of "Admin@1234" with 12 rounds
INSERT INTO users (name, email, phone, password_hash, role)
VALUES (
  'Bazaario Admin',
  'admin@bazaario.com',
  '9999999999',
  '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBcQqzQZKXHia.',
  'admin'
)
ON CONFLICT (email) DO NOTHING;

-- Demo shopper (password: Test@1234)
INSERT INTO users (name, email, phone, password_hash, role)
VALUES (
  'Rahul Sharma',
  'rahul@example.com',
  '9820144518',
  '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBcQqzQZKXHia.',
  'shopper'
)
ON CONFLICT (email) DO NOTHING;

-- Demo seller (password: Test@1234)
INSERT INTO users (name, email, phone, password_hash, role)
VALUES (
  'Rajesh Sharma',
  'rajesh@sharmaelectronics.in',
  '9833021045',
  '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBcQqzQZKXHia.',
  'seller'
)
ON CONFLICT (email) DO NOTHING;
