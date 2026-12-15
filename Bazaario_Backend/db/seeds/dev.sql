-- Canonical category reference data; no demo users or marketplace records.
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
