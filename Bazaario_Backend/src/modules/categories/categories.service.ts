import { db } from '../../config/db';
import { cacheGet, cacheSet, cacheDel } from '../../config/redis';

export async function getAllCategories() {
  const cached = await cacheGet<unknown[]>('category:list');
  if (cached) return cached;
  const result = await db.query(
    `SELECT c.*,
       COUNT(p.id) FILTER (WHERE p.is_active = true AND p.status != 'draft')::int as product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     GROUP BY c.id
     ORDER BY c.name`
  );
  await cacheSet('category:list', result.rows, 3600);
  return result.rows;
}

export async function createCategory(data: { name: string; slug: string; icon_name: string; description?: string }) {
  const result = await db.query(
    'INSERT INTO categories (name, slug, icon_name, description) VALUES ($1, $2, $3, $4) RETURNING *',
    [data.name, data.slug, data.icon_name || 'tag', data.description ?? null]
  );
  await cacheDel('category:list');
  return result.rows[0];
}

export async function updateCategory(id: string, data: Partial<{ name: string; slug: string; icon_name: string; description: string }>) {
  const fields: string[] = [];
  const values: unknown[] = [];
  let i = 1;
  if (data.name) { fields.push(`name = $${i++}`); values.push(data.name); }
  if (data.slug) { fields.push(`slug = $${i++}`); values.push(data.slug); }
  if (data.icon_name) { fields.push(`icon_name = $${i++}`); values.push(data.icon_name); }
  if (data.description !== undefined) { fields.push(`description = $${i++}`); values.push(data.description); }
  if (!fields.length) return null;
  values.push(id);
  const result = await db.query(
    `UPDATE categories SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
    values
  );
  await cacheDel('category:list');
  return result.rows[0];
}
