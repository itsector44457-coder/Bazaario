import { db } from '../config/db';
import { AppError } from '../middleware/errorHandler';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/**
 * Resolve a category filter (uuid, slug or display name) to the id of that
 * category plus the ids of its direct subcategories, so filtering by a platform
 * category also includes products filed under seller subcategories.
 * Returns null when the filter is absent / 'all' / unknown.
 */
export async function resolveCategoryAndChildren(filter?: string | null): Promise<string[] | null> {
  const value = String(filter ?? '').trim();
  if (!value || value === 'all' || value === 'All categories') return null;

  let baseId: string | null = null;
  if (UUID_REGEX.test(value)) {
    const exists = await db.query('SELECT id FROM categories WHERE id = $1', [value]);
    baseId = (exists.rows[0]?.id as string | undefined) ?? null;
  } else {
    const match = await db.query(
      `SELECT id FROM categories
       WHERE (LOWER(slug) = LOWER($1) OR LOWER(name) = LOWER($1)) AND is_active = true
       ORDER BY parent_id NULLS FIRST
       LIMIT 1`,
      [value]
    );
    baseId = (match.rows[0]?.id as string | undefined) ?? null;
  }
  if (!baseId) return null;

  const children = await db.query('SELECT id FROM categories WHERE parent_id = $1', [baseId]);
  return [baseId, ...(children.rows.map((row) => row.id as string))];
}

/**
 * Resolve the category a seller product should be filed under.
 * Accepts an explicit category_id (platform category or the seller's own
 * subcategory) or a slug/name label, and enforces ownership rules.
 */
export async function resolveProductCategoryId(
  sellerId: string,
  data: Record<string, unknown>
): Promise<string | null> {
  const explicit = (data.category_id as string | undefined)?.trim();
  if (explicit) {
    const result = await db.query(
      'SELECT id, owner_id FROM categories WHERE id = $1 AND is_active = true',
      [explicit]
    );
    const row = result.rows[0] as { id: string; owner_id: string | null } | undefined;
    if (!row) throw new AppError(400, 'UNKNOWN_CATEGORY', 'Selected category does not exist');
    if (row.owner_id && row.owner_id !== sellerId) {
      throw new AppError(403, 'FORBIDDEN_CATEGORY', 'You can only use platform categories or your own subcategories');
    }
    return row.id;
  }

  const label = String(data.category ?? '').trim();
  if (label) {
    const result = await db.query(
      `SELECT id, owner_id FROM categories
       WHERE (LOWER(slug) = LOWER($1) OR LOWER(name) = LOWER($1))
         AND is_active = true
         AND (owner_id IS NULL OR owner_id = $2)
       ORDER BY owner_id NULLS FIRST
       LIMIT 1`,
      [label, sellerId]
    );
    const row = result.rows[0] as { id: string } | undefined;
    if (row) return row.id;
  }
  return null;
}
