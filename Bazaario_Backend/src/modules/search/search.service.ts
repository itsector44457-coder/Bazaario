import { db } from '../../config/db';
import { cacheGet, cacheSet } from '../../config/redis';
import { parsePagination, buildMeta } from '../../utils/pagination';
import { resolveCategoryAndChildren } from '../../utils/categories';
import type { Request } from 'express';

export async function search(query: Request['query']) {
  const {
    q = '',
    category,
    brand,
    min_price,
    max_price,
    min_rating,
    has_delivery,
    has_pickup,
    cod,
    verified_only,
    open_now,
    in_stock,
    deals_only,
    sort = 'relevance',
  } = query;
  const { page, limit, offset } = parsePagination(query);

  const rawQ = String(q).trim();
  const normalizedQ = rawQ.toLowerCase();

  const conditions: string[] = ['p.is_active = true', `p.status != 'draft'`, `COALESCE(s.status, 'approved') = 'approved'`];
  const values: unknown[] = [];
  let idx = 1;

  // Treat special filter keywords nicely while also handling real text search
  const isSpecialDeals = normalizedQ === 'deals' || normalizedQ === 'deals of the day';
  const isSpecialAll = !rawQ || normalizedQ === 'all' || normalizedQ === 'nearby' || normalizedQ === 'shops';

  let tsRankExpr = '';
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
    const categoryIds = await resolveCategoryAndChildren(String(category));
    if (categoryIds) {
      conditions.push(`p.category_id = ANY($${idx++}::uuid[])`);
      values.push(categoryIds);
    }
  }

  if (brand && String(brand).trim()) {
    const brandList = String(brand)
      .split(',')
      .map((b) => b.trim().toLowerCase())
      .filter(Boolean);
    if (brandList.length > 0) {
      conditions.push(`LOWER(COALESCE(p.brand, '')) = ANY($${idx++}::text[])`);
      values.push(brandList);
    }
  }
  if (min_price !== undefined && min_price !== '' && Number.isFinite(Number(min_price))) {
    conditions.push(`p.price >= $${idx++}`);
    values.push(Number(min_price));
  }
  if (max_price !== undefined && max_price !== '' && Number.isFinite(Number(max_price))) {
    conditions.push(`p.price <= $${idx++}`);
    values.push(Number(max_price));
  }
  if (min_rating !== undefined && min_rating !== '' && Number.isFinite(Number(min_rating)) && Number(min_rating) > 0) {
    conditions.push(`p.rating >= $${idx++}`);
    values.push(Number(min_rating));
  }
  if (in_stock === 'true') {
    conditions.push(`p.in_stock = true`);
  }
  if (has_delivery === 'true') {
    conditions.push(`(s.has_delivery = true OR COALESCE((p.fulfillment->>'homeDelivery')::boolean, false) = true)`);
  }
  if (has_pickup === 'true') {
    conditions.push(`(s.has_pickup = true OR COALESCE((p.fulfillment->>'storePickup')::boolean, false) = true)`);
  }
  if (cod === 'true') {
    conditions.push(`COALESCE((p.fulfillment->>'cod')::boolean, false) = true`);
  }
  if (verified_only === 'true') {
    conditions.push(`s.status = 'approved'`);
  }
  if (open_now === 'true') {
    conditions.push(
      `(s.open_time IS NOT NULL AND s.close_time IS NOT NULL AND (
        (s.open_time <= s.close_time AND (NOW() AT TIME ZONE 'Asia/Kolkata')::time BETWEEN s.open_time AND s.close_time)
        OR (s.open_time > s.close_time AND ((NOW() AT TIME ZONE 'Asia/Kolkata')::time >= s.open_time OR (NOW() AT TIME ZONE 'Asia/Kolkata')::time <= s.close_time))
      ))`
    );
  }

  const sortMap: Record<string, string> = {
    relevance: tsRankExpr
      ? `${tsRankExpr} DESC, p.rating DESC, p.reviews_count DESC`
      : 'p.rating DESC, p.reviews_count DESC, p.created_at DESC',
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
