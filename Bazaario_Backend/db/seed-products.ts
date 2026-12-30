import dotenv from 'dotenv';
dotenv.config();

import { seedDemoCatalog, DEMO_CATALOG, DEMO_PRODUCT_COUNT } from '../src/modules/admin/demoCatalog.service';
import { db } from '../src/config/db';

/**
 * Usage: npm run db:seed-products
 * 6 demo shops (Bhopal) + 54 products live DB me add karta hai.
 * Dobara chalane par duplicate nahi banta (idempotent).
 * Super Admin panel se bhi yehi kaam "Add demo products" button se hota hai.
 */
async function main() {
  console.log(`Catalogue: ${DEMO_CATALOG.length} shops, ${DEMO_PRODUCT_COUNT} products`);
  const result = await seedDemoCatalog();
  console.log(JSON.stringify(result, null, 2));
  console.log('Done. Demo seller login: demo.seller@bazaario.online / DemoSeller@123');
}

main()
  .catch((err) => {
    console.error('Product seeding failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.end();
    process.exit(process.exitCode ?? 0);
  });
