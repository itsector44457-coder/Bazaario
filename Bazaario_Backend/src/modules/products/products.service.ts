import { db } from '../../config/db';
import { cacheGet, cacheSet, cacheDel } from '../../config/redis';
import { AppError } from '../../middleware/errorHandler';
import { parsePagination, buildMeta } from '../../utils/pagination';
import { applyGeoFilters, parseGeoState, parseRadiusKm, parseUserCoords, resolveShopState, SHOP_PIN_STATE_SQL } from '../../utils/geo';
import { resolveCategoryAndChildren, resolveProductCategoryId } from '../../utils/categories';
import type { Request } from 'express';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function listProducts(query: Request['query']) {
  const { page, limit, offset } = parsePagination(query);
  const {
    q,
    category,
    category_id,
    shop_id,
    brand,
    min_price,
    max_price,
    min_rating,
    in_stock,
    has_delivery,
    has_pickup,
    cod,
    verified_only,
    open_now,
    deals_only,
    featured,
    tag,
    sort = 'created_at',
  } = query;

  const conditions = ['p.is_active = true', `p.status != 'draft'`, `COALESCE(s.status, 'approved') = 'approved'`];
  const values: unknown[] = [];
  let idx = 1;

  if (q && String(q).trim()) {
    const term = `%${String(q).trim()}%`;
    conditions.push(`(p.name ILIKE $${idx} OR COALESCE(p.description, '') ILIKE $${idx} OR COALESCE(p.brand, '') ILIKE $${idx} OR COALESCE(s.name, '') ILIKE $${idx})`);
    values.push(term);
    idx++;
  }

  const categoryIds = await resolveCategoryAndChildren((category_id ?? category) as string | undefined);
  if (categoryIds) {
    conditions.push(`p.category_id = ANY($${idx++}::uuid[])`);
    values.push(categoryIds);
  }

  if (shop_id) {
    conditions.push(`p.shop_id = $${idx++}`);
    values.push(shop_id);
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
  if (deals_only === 'true') {
    conditions.push(`p.original_price IS NOT NULL AND p.original_price > p.price`);
  }
  if (featured === 'true') {
    conditions.push(`p.is_featured = true`);
  }
  if (tag && String(tag).trim()) {
    conditions.push(`LOWER(p.tag) = LOWER($${idx++})`);
    values.push(String(tag).trim());
  }

  const geo = applyGeoFilters(query, 's', values, { applyCity: true });
  conditions.push(...geo.conditions);
  idx = values.length + 1;


  const sortMap: Record<string, string> = {
    price_asc: 'p.price ASC',
    price_desc: 'p.price DESC',
    rating: 'p.rating DESC, p.reviews_count DESC',
    newest: 'p.created_at DESC',
    discount: 'COALESCE((p.original_price - p.price) / NULLIF(p.original_price, 0), 0) DESC',
    created_at: 'p.created_at DESC',
  };
  const baseOrderBy = sortMap[sort as string] ?? 'p.created_at DESC';
  const orderBy =
    geo.coords && sort !== 'price_asc' && sort !== 'price_desc'
      ? `distance_km ASC NULLS LAST, ${baseOrderBy}`
      : baseOrderBy;
  const where = conditions.join(' AND ');

  const [data, count] = await Promise.all([
    db.query(
      `SELECT p.*,
         s.name as shop_name,
         s.city as shop_city, s.pincode as shop_pincode,
         s.distance_label as store_distance,
         ${geo.distanceSelectSql},
         (${SHOP_PIN_STATE_SQL}) AS shop_state,
         s.has_delivery,
         s.has_pickup,
         s.rating as shop_rating,
         s.photo_url as shop_photo,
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

  data.rows.forEach((r: { shop_city?: string; shop_pincode?: string; shop_state?: string }) => {
    r.shop_state = resolveShopState(r.shop_city, r.shop_pincode);
  });

  return {
    products: data.rows,
    meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit),
  };
}

export async function getProductFacets() {
  const [catsRes, brandsRes, priceRes, totalRes] = await Promise.all([
    db.query(
      `SELECT c.id, c.name, c.slug, c.icon_name,
         COUNT(p.id)::int as product_count
       FROM categories c
       LEFT JOIN categories sc ON sc.parent_id = c.id AND sc.is_active = true
       LEFT JOIN products p
         ON (p.category_id = c.id OR p.category_id = sc.id)
         AND p.is_active = true
         AND p.status != 'draft'
       WHERE c.parent_id IS NULL AND c.is_active = true
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name ASC`
    ),
    db.query(
      `SELECT TRIM(p.brand) as name, COUNT(*)::int as count
       FROM products p
       WHERE p.is_active = true
         AND p.status != 'draft'
         AND p.brand IS NOT NULL
         AND TRIM(p.brand) != ''
       GROUP BY TRIM(p.brand)
       ORDER BY count DESC, name ASC
       LIMIT 30`
    ),
    db.query(
      `SELECT COALESCE(MIN(p.price), 0) as min_price,
              COALESCE(MAX(p.price), 0) as max_price
       FROM products p
       WHERE p.is_active = true AND p.status != 'draft'`
    ),
    db.query(
      `SELECT COUNT(*)::int as total
       FROM products p
       WHERE p.is_active = true AND p.status != 'draft'`
    ),
  ]);

  return {
    total_products: Number((totalRes.rows[0] as { total: number }).total ?? 0),
    categories: catsRes.rows,
    brands: brandsRes.rows,
    price_range: {
      min: Number((priceRes.rows[0] as { min_price: number }).min_price ?? 0),
      max: Number((priceRes.rows[0] as { max_price: number }).max_price ?? 0),
    },
  };
}

export async function getTrending(query: Request['query'] = {}) {
  const category = query.category ? String(query.category) : '';
  const cacheKey = `products:trending:${category || 'all'}`;
  const hasGeoParams = Boolean(
    parseUserCoords(query) ||
      parseGeoState(query) ||
      parseRadiusKm(query) ||
      (typeof query.city === 'string' && query.city.trim())
  );
  const cached = hasGeoParams ? null : await cacheGet<unknown[]>(cacheKey);
  if (cached) return cached;

  const categoryIds = await resolveCategoryAndChildren(category);
  const values: unknown[] = [];
  let catFilter = '';
  if (categoryIds) {
    catFilter = `AND p.category_id = ANY($1::uuid[])`;
    values.push(categoryIds);
  }

  const geo = applyGeoFilters(query, 's', values, { applyCity: true });
  const geoFilter = geo.conditions.length ? `AND ${geo.conditions.join(' AND ')}` : '';


  const result = await db.query(
    `SELECT p.*,
       s.name as shop_name,
       s.city as shop_city, s.pincode as shop_pincode,
       s.distance_label as store_distance,
       s.has_delivery,
       s.has_pickup,
       c.name as category_name,
       c.slug as category_slug,
       CASE
         WHEN p.original_price IS NOT NULL AND p.original_price > p.price
         THEN ROUND(((p.original_price - p.price) / p.original_price * 100)::numeric, 0)::int
         ELSE 0
       END as discount_percentage,
       ${geo.distanceSelectSql},
       (${SHOP_PIN_STATE_SQL}) AS shop_state
     FROM products p
     LEFT JOIN shops s ON s.id = p.shop_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.is_active = true AND p.in_stock = true AND p.status != 'draft'
       AND COALESCE(s.status, 'approved') = 'approved' ${catFilter} ${geoFilter}
     ORDER BY ${geo.coords ? 'distance_km ASC NULLS LAST, ' : ''}p.is_featured DESC, (p.rating * GREATEST(p.reviews_count, 1)) DESC
     LIMIT 12`,
    values
  );

  result.rows.forEach((r: { shop_city?: string; shop_pincode?: string; shop_state?: string }) => {
    r.shop_state = resolveShopState(r.shop_city, r.shop_pincode);
  });
  if (!hasGeoParams) await cacheSet(cacheKey, result.rows, 300);
  return result.rows;
}

export async function getDeals(query: Request['query'] = {}) {
  const category = query.category ? String(query.category) : '';
  const limit = Math.min(50, Math.max(1, parseInt(String(query.limit ?? '20'), 10) || 20));

  const configRes = await db.query(
    `SELECT value FROM storefront_settings WHERE key = 'deals_config'`
  );
  const mode =
    (configRes.rows[0]?.value as { mode?: string } | undefined)?.mode === 'curated'
      ? 'curated'
      : 'auto';

  const categoryIds = await resolveCategoryAndChildren(category);
  const values: unknown[] = [];
  const conditions = [`p.is_active = true`, `p.status != 'draft'`, `COALESCE(s.status, 'approved') = 'approved'`];

  if (mode === 'curated') {
    conditions.push(`p.is_deal = true`);
  } else {
    conditions.push(`(p.is_deal = true OR (p.original_price IS NOT NULL AND p.original_price > p.price))`);
  }

  if (categoryIds) {
    conditions.push(`p.category_id = ANY($${values.length + 1}::uuid[])`);
    values.push(categoryIds);
  }

  const geo = applyGeoFilters(query, 's', values, { applyCity: true });
  conditions.push(...geo.conditions);


  const result = await db.query(
    `SELECT p.*,
       s.name as shop_name,
       s.city as shop_city, s.pincode as shop_pincode,
       s.distance_label as store_distance,
       s.has_delivery,
       s.has_pickup,
       c.name as category_name,
       c.slug as category_slug,
       CASE
         WHEN p.original_price IS NOT NULL AND p.original_price > p.price
         THEN ROUND(((p.original_price - p.price) / p.original_price * 100)::numeric, 0)::int
         ELSE 0
       END as discount_percentage,
       ${geo.distanceSelectSql},
       (${SHOP_PIN_STATE_SQL}) AS shop_state,
       CASE
         WHEN p.deal_expires_at > NOW()
         THEN GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (p.deal_expires_at - NOW())) / 60)::int)
         ELSE NULL
       END as expires_in_minutes
     FROM products p
     LEFT JOIN shops s ON s.id = p.shop_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY ${geo.coords ? 'distance_km ASC NULLS LAST, ' : ''}p.is_deal DESC, p.deal_priority DESC, discount_percentage DESC, p.rating DESC
     LIMIT $${values.length + 1}`,
    [...values, limit]
  );

  result.rows.forEach((r: { shop_city?: string; shop_pincode?: string; shop_state?: string }) => {
    r.shop_state = resolveShopState(r.shop_city, r.shop_pincode);
  });
  return result.rows;
}

export async function getProduct(productId: string) {
  let result;
  if (UUID_REGEX.test(productId)) {
    result = await db.query(
      `SELECT p.*,
         s.name as shop_name,
         s.id as shop_id,
         s.address as shop_address,
         s.city as shop_city, s.pincode as shop_pincode,
         s.phone as shop_phone,
         s.rating as shop_rating,
         s.reviews_count as shop_reviews_count,
         s.distance_label as store_distance,
         s.open_time as shop_open_time,
         s.close_time as shop_close_time,
         s.has_delivery,
         s.has_pickup,
         s.photo_url as shop_photo,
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
       WHERE p.id = $1 AND p.is_active = true
           AND EXISTS (SELECT 1 FROM shops sx WHERE sx.id = p.shop_id AND sx.status = 'approved')`,
      [productId]
    );
  } else {
    result = await db.query(
      `SELECT p.*,
         s.name as shop_name,
         s.id as shop_id,
         s.address as shop_address,
         s.city as shop_city, s.pincode as shop_pincode,
         s.phone as shop_phone,
         s.rating as shop_rating,
         s.reviews_count as shop_reviews_count,
         s.distance_label as store_distance,
         s.open_time as shop_open_time,
         s.close_time as shop_close_time,
         s.has_delivery,
         s.has_pickup,
         s.photo_url as shop_photo,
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
       WHERE p.sku = $1 AND p.is_active = true
           AND EXISTS (SELECT 1 FROM shops sx WHERE sx.id = p.shop_id AND sx.status = 'approved')`,
      [productId]
    );
  }

  if (!result.rowCount) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  }

  const product = result.rows[0] as { id: string; shop_id: string };

  const [reviewsRes, moreRes] = await Promise.all([
    db.query(
      `SELECT r.*, u.name as user_name, u.avatar_url
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.product_id = $1
       ORDER BY r.created_at DESC
       LIMIT 20`,
      [product.id]
    ),
    db.query(
      `SELECT p.*, s.name as shop_name, c.name as category_name
       FROM products p
       LEFT JOIN shops s ON s.id = p.shop_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.shop_id = $1 AND p.id != $2 AND p.is_active = true AND p.status != 'draft'
       AND EXISTS (SELECT 1 FROM shops sx WHERE sx.id = p.shop_id AND sx.status = 'approved')
       ORDER BY p.rating DESC, p.created_at DESC
       LIMIT 4`,
      [product.shop_id, product.id]
    ),
  ]);

  return {
    ...product,
    reviews: reviewsRes.rows,
    more_from_seller: moreRes.rows,
  };
}

export async function addProductReview(
  productId: string,
  userId: string,
  data: { rating: number; title?: string; comment: string }
) {
  const prodRes = await db.query('SELECT id, shop_id FROM products WHERE id = $1 AND is_active = true', [productId]);
  if (!prodRes.rowCount) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  const prod = prodRes.rows[0] as { id: string; shop_id: string };

  const rating = Math.min(5, Math.max(1, Math.round(Number(data.rating) || 5)));

  const inserted = await db.query(
    `INSERT INTO reviews (user_id, shop_id, product_id, rating, title, comment, is_verified_purchase)
     VALUES ($1, $2, $3, $4, $5, $6, true)
     RETURNING *`,
    [userId, prod.shop_id, prod.id, rating, data.title ?? null, data.comment]
  );

  // Recalculate product rating and reviews_count
  await db.query(
    `UPDATE products
     SET rating = COALESCE((SELECT ROUND(AVG(rating)::numeric, 2) FROM reviews WHERE product_id = $1), rating),
         reviews_count = (SELECT COUNT(*)::int FROM reviews WHERE product_id = $1)
     WHERE id = $1`,
    [prod.id]
  );

  await invalidateProductCaches();
  return inserted.rows[0];
}

export async function createProduct(sellerId: string, data: Record<string, unknown>) {
  const shopResult = await db.query(
    'SELECT id, status FROM shops WHERE owner_id = $1 ORDER BY created_at DESC LIMIT 1',
    [sellerId]
  );
  if (!shopResult.rowCount) {
    throw new AppError(403, 'SHOP_NOT_FOUND', 'Register a shop first before adding products');
  }
  const shop = shopResult.rows[0] as { id: string; status: string };
  if (shop.status !== 'approved') {
    throw new AppError(403, 'SHOP_NOT_APPROVED', 'Your shop must be approved before adding products');
  }

  const categoryId = await resolveProductCategoryId(sellerId, data);
  if (!categoryId) {
    throw new AppError(400, 'CATEGORY_REQUIRED', 'Select a category for the product');
  }

  const stockCount = Number(data.stock_count ?? 0);
  const statusInput = (data.status as string | undefined) ?? (stockCount === 0 ? 'out_of_stock' : stockCount <= 3 ? 'low_stock' : 'active');
  const isActive = statusInput === 'draft' ? false : (data.is_active !== undefined ? Boolean(data.is_active) : true);

  const result = await db.query(
    `INSERT INTO products (
       shop_id, name, description, price, original_price, category_id,
       stock_count, in_stock, images, features, tag, sku, brand, status,
       variants, specs, fulfillment, is_featured, delivery_eta, is_active
     )
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb,$16::jsonb,$17::jsonb,$18,$19,$20)
     RETURNING *`,
    [
      shop.id,
      data.name,
      data.description ?? null,
      Number(data.price),
      data.original_price !== undefined && data.original_price !== null ? Number(data.original_price) : null,
      categoryId,
      stockCount,
      stockCount > 0,
      Array.isArray(data.images) ? data.images : [],
      Array.isArray(data.features) ? data.features : [],
      data.tag ?? null,
      data.sku ?? `BZ-${Date.now().toString().slice(-6)}`,
      data.brand ?? null,
      statusInput,
      JSON.stringify(data.variants ?? []),
      JSON.stringify(data.specs ?? {}),
      JSON.stringify(data.fulfillment ?? { homeDelivery: true, storePickup: true, cod: true, returns: true }),
      Boolean(data.is_featured ?? false),
      data.delivery_eta ?? '30-45 mins',
      isActive,
    ]
  );

  await invalidateProductCaches();
  return result.rows[0];
}

export async function updateProduct(productId: string, sellerId: string, data: Record<string, unknown>) {
  const existing = await db.query(
    'SELECT p.id FROM products p JOIN shops s ON s.id = p.shop_id WHERE p.id = $1 AND s.owner_id = $2',
    [productId, sellerId]
  );
  if (!existing.rowCount) throw new AppError(404, 'NOT_FOUND', 'Product not found or not yours');

  if (data.category_id !== undefined || data.category !== undefined) {
    const categoryId = await resolveProductCategoryId(sellerId, data);
    if (!categoryId) throw new AppError(400, 'CATEGORY_REQUIRED', 'Select a category for the product');
    data.category_id = categoryId;
  }

  const jsonFields = new Set(['variants', 'specs', 'fulfillment']);
  const allowed = [
    'name', 'description', 'price', 'original_price', 'category_id',
    'stock_count', 'in_stock', 'images', 'features', 'tag', 'sku',
    'brand', 'status', 'variants', 'specs', 'fulfillment', 'is_featured',
    'delivery_eta', 'is_active',
  ];

  // Auto-sync in_stock and status when stock_count changes
  if (data.stock_count !== undefined && data.in_stock === undefined) {
    const qty = Number(data.stock_count);
    data.in_stock = qty > 0;
    if (data.status === undefined) {
      data.status = qty <= 0 ? 'out_of_stock' : qty <= 3 ? 'low_stock' : 'active';
    }
  }

  const fields: string[] = [];
  const values: unknown[] = [];
  let i = 1;
  for (const key of allowed) {
    if (data[key] !== undefined) {
      if (jsonFields.has(key)) {
        fields.push(`${key} = $${i++}::jsonb`);
        values.push(JSON.stringify(data[key]));
      } else {
        fields.push(`${key} = $${i++}`);
        values.push(data[key]);
      }
    }
  }

  if (!fields.length) throw new AppError(400, 'NO_FIELDS', 'Nothing to update');
  values.push(productId);
  const result = await db.query(
    `UPDATE products SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
    values
  );

  await invalidateProductCaches();
  return result.rows[0];
}

export async function deleteProduct(productId: string, sellerId: string) {
  const result = await db.query(
    'UPDATE products SET is_active = false, status = $3 FROM shops WHERE products.shop_id = shops.id AND products.id = $1 AND shops.owner_id = $2 RETURNING products.id',
    [productId, sellerId, 'draft']
  );
  if (!result.rowCount) throw new AppError(404, 'NOT_FOUND', 'Product not found or not yours');
  await invalidateProductCaches();
}

async function invalidateProductCaches(): Promise<void> {
  await Promise.all([
    cacheDel('products:trending:all'),
    cacheDel('products:deals:all:20'),
    cacheDel('products:deals:all:10'),
  ]);
}
