INSERT INTO categories (name, slug, icon_name, description) VALUES
  ('Grocery', 'grocery', 'ShoppingBasket', 'Fresh groceries & daily essentials'),
  ('Electronics', 'electronics', 'Cpu', 'Mobiles, audio, smartwatches & accessories'),
  ('Fashion', 'fashion', 'Shirt', 'Clothing, kurtas, bags & footwear'),
  ('Home', 'home', 'Sofa', 'Home decor, kitchenware & lighting'),
  ('Health', 'health', 'HeartPulse', 'Skincare, pharmacy & wellness'),
  ('Food', 'food', 'UtensilsCrossed', 'Bakery, spices & gourmet local food'),
  ('Sports', 'sports', 'Dumbbell', 'Running shoes, fitness & outdoor gear'),
  ('Books', 'books', 'BookOpen', 'Books, stationery & office supplies')
ON CONFLICT (slug) DO NOTHING;
