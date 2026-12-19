import { db } from '../../config/db';
import { cacheGet, cacheSet, cacheDel } from '../../config/redis';
import { AppError } from '../../middleware/errorHandler';
import { slugify } from '../../utils/categories';

const LIST_CACHE_KEY = 'category:list:v2';
const ADMIN_LIST_CACHE_KEY = 'admin:categories:list:v2';

export interface CategoryInput {
  name?: string;
  slug?: string;
  icon_name?: string;
  description?: string;
  sort_order?: number;
  is_active?: boolean;
}

export async function invalidateCategoryCaches(): Promise<void> {
  await Promise.all([
    cacheDel(LIST_CACHE_KEY),
    cacheDel(ADMIN_LIST_CACHE_KEY),
    cacheDel('admin:dashboard:stats'),
  ]);
}

/** Public list: active platform categories with rolled-up subcategory/product counts. */
export async function getAllCategories() {
  const cached = await cacheGet<unknown[]>(LIST_CACHE_KEY);
  if (cached) return cached;

  const result = await db.query(
    `SELECT c.id, c.name, c.slug, c.icon_name, c.description, c.sort_order,
       (SELECT COUNT(*)::int FROM categories sc
         WHERE sc.parent_id = c.id AND sc.is_active = true) as sub_count,
       (SELECT COUNT(*)::int FROM products p
         WHERE p.is_active = true AND p.status != 'draft'
           AND p.category_id IN (SELECT id FROM categories WHERE id = c.id OR parent_id = c.id)
       ) as product_count
     FROM categories c
     WHERE c.parent_id IS NULL AND c.is_active = true
     ORDER BY c.sort_order ASC, c.name ASC`
  );

  await cacheSet(LIST_CACHE_KEY, result.rows, 3600);
  return result.rows;
}

/** Admin taxonomy: platform categories + every seller subcategory, with audit columns. */
export async function listAdminCategories() {
  const cached = await cacheGet<unknown[]>(ADMIN_LIST_CACHE_KEY);
  if (cached) return cached;

  const result = await db.query(
    `SELECT c.*,
       p.name as parent_name,
       CASE WHEN c.parent_id IS NULL THEN 'platform' ELSE 'seller' END as level,
       u.name as owner_name,
       s.name as owner_shop_name,
       (SELECT COUNT(*)::int FROM products pr
         WHERE pr.category_id = c.id AND pr.is_active = true) as product_count,
       (SELECT COUNT(*)::int FROM categories sc
         WHERE sc.parent_id = c.id AND sc.is_active = true) as sub_count
     FROM categories c
     LEFT JOIN categories p ON p.id = c.parent_id
     LEFT JOIN users u ON u.id = c.owner_id
     LEFT JOIN shops s ON s.owner_id = c.owner_id
     ORDER BY c.parent_id NULLS FIRST, c.name ASC`
  );

  await cacheSet(ADMIN_LIST_CACHE_KEY, result.rows, 60);
  return result.rows;
}

/** Admin-only: platform-level category creation. Subcategories are seller-owned. */
export async function createCategory(data: CategoryInput) {
  const name = String(data.name ?? '').trim();
  if (name.length < 2) {
    throw new AppError(400, 'INVALID_NAME', 'Category name must be at least 2 characters');
  }
  const slug = slugify(String(data.slug ?? name));
  if (!slug) throw new AppError(400, 'INVALID_SLUG', 'Could not derive a slug from the category name');

  const dup = await db.query('SELECT id FROM categories WHERE slug = $1', [slug]);
  if (dup.rowCount) throw new AppError(409, 'CATEGORY_SLUG_TAKEN', `Slug "${slug}" is already in use`);

  const result = await db.query(
    `INSERT INTO categories (name, slug, icon_name, description, sort_order)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [name, slug, data.icon_name || 'tag', data.description ?? null, Number(data.sort_order ?? 0)]
  );

  await invalidateCategoryCaches();
  return result.rows[0];
}

export async function updateCategory(id: string, data: CategoryInput) {
  const updates: Record<string, unknown> = {};

  if (data.name !== undefined) {
    const name = String(data.name).trim();
    if (name.length < 2) throw new AppError(400, 'INVALID_NAME', 'Category name must be at least 2 characters');
    updates.name = name;
  }
  if (data.slug !== undefined) {
    const slug = slugify(String(data.slug));
    if (!slug) throw new AppError(400, 'INVALID_SLUG', 'Slug cannot be empty');
    const dup = await db.query('SELECT id FROM categories WHERE slug = $1 AND id != $2', [slug, id]);
    if (dup.rowCount) throw new AppError(409, 'CATEGORY_SLUG_TAKEN', `Slug "${slug}" is already in use`);
    updates.slug = slug;
  }
  if (data.icon_name !== undefined) updates.icon_name = data.icon_name || 'tag';
  if (data.description !== undefined) updates.description = data.description;
  if (data.sort_order !== undefined) updates.sort_order = Number(data.sort_order);
  if (data.is_active !== undefined) updates.is_active = Boolean(data.is_active);

  const keys = Object.keys(updates);
  if (!keys.length) throw new AppError(400, 'NO_FIELDS', 'Nothing to update');

  const assignments = keys.map((key, position) => `${key} = $${position + 1}`);
  const values = keys.map((key) => updates[key]);
  values.push(id);
  const result = await db.query(
    `UPDATE categories SET ${assignments.join(', ')} WHERE id = $${values.length} RETURNING *`,
    values
  );
  if (!result.rowCount) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found');

  await invalidateCategoryCaches();
  return result.rows[0];
}

export async function deleteCategory(id: string) {
  const usage = await db.query(
    `SELECT
       (SELECT COUNT(*)::int FROM categories WHERE parent_id = $1) as subcategories,
       (SELECT COUNT(*)::int FROM products WHERE category_id = $1 AND is_active = true) as products`,
    [id]
  );
  const row = usage.rows[0] as { subcategories: number; products: number };
  if (row.subcategories > 0) {
    throw new AppError(409, 'CATEGORY_HAS_SUBCATEGORIES', 'Seller subcategories still exist under this category');
  }
  if (row.products > 0) {
    throw new AppError(409, 'CATEGORY_IN_USE', 'Active products are still attached to this category');
  }

  const result = await db.query('DELETE FROM categories WHERE id = $1 RETURNING id', [id]);
  if (!result.rowCount) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found');

  await invalidateCategoryCaches();
  return { deleted: true };
}
