import dotenv from 'dotenv';
import { Pool } from 'pg';
import { buildPoolConfig } from '../src/config/db';

dotenv.config();

// Neon best practice: run seeding over the direct (unpooled) connection when available
const db = new Pool(buildPoolConfig(process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || ''));

async function seedCategories(): Promise<void> {
  const categories = [
    { name: 'Grocery', slug: 'grocery', icon: 'ShoppingBasket', description: 'Fresh groceries & daily essentials' },
    { name: 'Electronics', slug: 'electronics', icon: 'Cpu', description: 'Mobiles, audio, smartwatches & accessories' },
    { name: 'Fashion', slug: 'fashion', icon: 'Shirt', description: 'Clothing, kurtas, bags & footwear' },
    { name: 'Home', slug: 'home', icon: 'Sofa', description: 'Home decor, kitchenware & lighting' },
    { name: 'Health', slug: 'health', icon: 'HeartPulse', description: 'Skincare, pharmacy & wellness' },
    { name: 'Food', slug: 'food', icon: 'UtensilsCrossed', description: 'Bakery, spices & gourmet local food' },
    { name: 'Sports', slug: 'sports', icon: 'Dumbbell', description: 'Running shoes, fitness & outdoor gear' },
    { name: 'Books', slug: 'books', icon: 'BookOpen', description: 'Books, stationery & office supplies' },
  ];

  for (const category of categories) {
    await db.query(
      `INSERT INTO categories (name, slug, icon_name, description)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (slug) DO UPDATE
       SET name = EXCLUDED.name, icon_name = EXCLUDED.icon_name,
           description = EXCLUDED.description`,
      [category.name, category.slug, category.icon, category.description]
    );
  }
}

seedCategories()
  .then(() => console.log('Category reference data is ready.'))
  .catch((error: unknown) => {
    console.error('Category seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(() => db.end());
