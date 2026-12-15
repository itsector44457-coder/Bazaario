import { db } from '../../config/db';
import { cacheGet, cacheSet } from '../../config/redis';
import { parsePagination, buildMeta } from '../../utils/pagination';
import type { Request } from 'express';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function search(query: Request['query']) {
  const {
    q = '',
    category,
    min_price,
    max_price,
    min_rating,
    has_delivery,
    has_pickup,
    in_stock,
    deals_only,
    sort = 'relevance',
  } = query;
  const { page, limit, offset } = parsePagination(query);

  const rawQ = String(q).trim();
  const normalizedQ = rawQ.toLowerCase();

  const conditions: string[] = ['p.is_active = true', `p.status != 'draft'`];
  const values: unknown[] = [];
  let idx = 1;

  // Treat special filter keywords nicely while also handling real text search
  const isSpecialDeals = normalizedQ === 'deals' || normalizedQ === 'deals of the day';
  const isSpecialAll = !rawQ || normalizedQ === 'all' || normalizedQ === 'nearby' || normalizedQ === 'shops';

  let tsRankExpr = '0';
  if (isSpecialDeals) {
    conditions.push(`p.original_price IS NOT NULL AND p.original_price > p.price`);
  } else if (!isSpecialAll) {
    const likeTerm = `%${rawQ}%`;
    const searchParamIdx = idx++;
    const tsParamIdx = idx++;
    values.push(likeTerm, rawQ);
    conditions.push(
      `(p.search_vector @@ websearch_to_tsquery('english', $${tsParamIdx})
        OR p.name ILIKE $${searchParamIdx}
        OR COALESCE(p.description, '') ILIKE $${searchParamIdx}
        OR COALESCE(p.brand, '') ILIKE $${searchParamIdx}
        OR COALESCE(s.name, '') ILIKE $${searchParamIdx}
        OR COALESCE(c.name, '') ILIKE $${searchParamIdx})`
    );
    tsRankExpr = `ts_rank(p.search_vector, websearch_to_tsquery('english', $${tsParamIdx}))`;
  }

  if (deals_only === 'true') {
    conditions.push(`p.original_price IS NOT NULL AND p.original_price > p.price`);
  }

  if (category && String(category) !== 'all') {
    const catStr = String(category);
    if (UUID_REGEX.test(catStr)) {
      conditions.push(`p.category_id = $${idx++}`);
      values.push(catStr);
    } else {
      conditions.push(`(LOWER(c.slug) = LOWER($${idx}) OR LOWER(c.name) = LOWER($${idx}))`);
      values.push(catStr);
      idx++;
    }
  }

  if (min_price !== undefined && min_price !== '') {
    conditions.push(`p.price >= $${idx++}`);
    values.push(Number(min_price));
  }
  if (max_price !== undefined && max_price !== '') {
    conditions.push(`p.price <= $${idx++}`);
    values.push(Number(max_price));
  }
  if (min_rating !== undefined && min_rating !== '') {
    conditions.push(`p.rating >= $${idx++}`);
    values.push(Number(min_rating));
  }
  if (in_stock === 'true') {
    conditions.push(`p.in_stock = true`);
  }
  if (has_delivery === 'true') {
    conditions.push(`s.has_delivery = true`);
  }
  if (has_pickup === 'true') {
    conditions.push(`s.has_pickup = true`);
  }

  const sortMap: Record<string, string> = {
    relevance: `${tsRankExpr} DESC, p.rating DESC, p.reviews_count DESC`,
    price_asc: 'p.price ASC',
    price_desc: 'p.price DESC',
    rating: 'p.rating DESC, p.reviews_count DESC',
    newest: 'p.created_at DESC',
    discount: 'COALESCE((p.original_price - p.price) / NULLIF(p.original_price, 0), 0) DESC',
  };
  const orderBy = sortMap[sort as string] ?? sortMap.relevance;
  const where = conditions.join(' AND ');

  const [data, count] = await Promise.all([
    db.query(
      `SELECT p.*,
         s.name as shop_name,
         s.id as shop_id,
         s.city as shop_city,
         s.distance_label as store_distance,
         s.has_delivery,
         s.has_pickup,
         c.name as category_name,
         c.slug as category_slug,
         CASE
           WHEN p.original_price IS NOT NULL AND p.original_price > p.price
           THEN ROUND(((p.original_price - p.price) / p.original_price * 100)::numeric, 0)::int
           ELSE 0
         END as discount_percentage
       FROM products p
       LEFT JOIN shops s ON s.id = p.shop_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ${where}
       ORDER BY ${orderBy}
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    ),
    db.query(
      `SELECT COUNT(*)
       FROM products p
       LEFT JOIN shops s ON s.id = p.shop_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ${where}`,
      values
    ),
  ]);

  return {
    results: data.rows,
    meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit),
  };
}

export async function suggestions(q: string) {
  const trimmed = q.trim();
  if (!trimmed) return [];

  const key = `search:suggest:${trimmed.toLowerCase()}`;
  const cached = await cacheGet<string[]>(key);
  if (cached) return cached;

  const result = await db.query(
    `SELECT DISTINCT name FROM products
     WHERE name ILIKE $1 AND is_active = true AND status != 'draft'
     ORDER BY name LIMIT 6`,
    [`%${trimmed}%`]
  );
  const names = result.rows.map((r) => r.name as string);
  await cacheSet(key, names, 300);
  return names;
}
