import { db } from '../../config/db';
import { cacheGet, cacheSet, cacheDel } from '../../config/redis';
import { AppError } from '../../middleware/errorHandler';
import { parsePagination, buildMeta } from '../../utils/pagination';
import { ALL_STATES, applyGeoFilters, citiesForState, resolveShopState, SHOP_PIN_STATE_SQL } from '../../utils/geo';
import { signAccessToken } from '../../utils/jwt';
import { resolveCategoryAndChildren } from '../../utils/categories';
import {
  sendAdminNewShopAlertEmail,
  sendShopApplicationReceivedEmail,
  fireAndForget,
} from '../../services/email.service';
import { createNotification, notifyAdmins } from '../notifications/notifications.service';
import type { Request } from 'express';

// Public shop payload columns. NEVER add pan_number, aadhaar_number,
// bank_account, ifsc_code, commission_rate or owner_id here — these are
// private KYC/business fields and the shop list/detail endpoints are
// unauthenticated.
const PUBLIC_SHOP_COLUMNS =
  's.id, s.name, s.category_id, s.phone, s.address, s.city, s.pincode, s.lat, s.lng, ' +
  's.open_time, s.close_time, s.has_delivery, s.has_pickup, s.photo_url, s.gstin, ' +
  's.description, s.status, s.rating, s.reviews_count, s.subscription_active, s.created_at';

export async function listShops(query: Request['query']) {
  const { page, limit, offset } = parsePagination(query);
  const { city, category_id, q } = query;

  // Public listing only ever shows approved shops — never trust a
  // client-supplied `status` filter (would enumerate pending/suspended KYC).
  const conditions: string[] = [`s.status = $1`];
  const values: unknown[] = ['approved'];
  let idx = 2;

  if (city) { conditions.push(`s.city ILIKE $${idx++}`); values.push(`%${city}%`); }
  if (category_id) { conditions.push(`s.category_id = $${idx++}`); values.push(category_id); }
  if (q && String(q).trim()) {
    conditions.push(`(s.name ILIKE $${idx} OR COALESCE(s.description, '') ILIKE $${idx} OR COALESCE(s.address, '') ILIKE $${idx})`);
    values.push(`%${String(q).trim()}%`);
    idx++;
  }

  const geo = applyGeoFilters(query, 's', values, { applyCity: false });
  conditions.push(...geo.conditions);
  idx = values.length + 1;



  const where = conditions.join(' AND ');

  const [data, count] = await Promise.all([
    db.query(
      `SELECT ${PUBLIC_SHOP_COLUMNS}, c.name as category_name, c.slug as category_slug, ${geo.distanceSelectSql}, (${SHOP_PIN_STATE_SQL}) AS state,
         COUNT(p.id) FILTER (WHERE p.is_active = true AND p.status != 'draft')::int as products_count
       FROM shops s
       LEFT JOIN categories c ON c.id = s.category_id
       LEFT JOIN products p ON p.shop_id = s.id
       WHERE ${where}
       GROUP BY s.id, c.name, c.slug
       ORDER BY ${geo.coords ? 'distance_km ASC NULLS LAST, ' : ''}s.rating DESC, s.reviews_count DESC, s.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    ),
    db.query(`SELECT COUNT(*) FROM shops s WHERE ${where}`, values),
  ]);

  data.rows.forEach((r: { city?: string; pincode?: string; state?: string }) => {
    r.state = resolveShopState(r.city, r.pincode);
  });

  return {
    shops: data.rows,
    meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit),
  };
}

export async function listShopStates() {
  const res = await db.query(
    `SELECT lower(trim(COALESCE(s.city,''))) AS city_key,
            left(trim(COALESCE(s.pincode,'')), 3) AS pin3,
            COUNT(*)::int AS c
     FROM shops s
     WHERE s.status = 'approved'
     GROUP BY 1, 2`
  );
  // Seed every state/UT from the City-List PDF map so the UI can show
  // a tab per state even before the first seller registers there.
  const counts = new Map<string, number>(ALL_STATES.map((st) => [st, 0]));
  for (const row of res.rows as Array<{ city_key: string; pin3: string; c: number }>) {
    const state = resolveShopState(row.city_key, row.pin3);
    counts.set(state, (counts.get(state) ?? 0) + Number(row.c));
  }
  return [...counts.entries()]
    .map(([state, shops_count]) => ({ state, shops_count }))
    .sort((a, b) => b.shops_count - a.shops_count || a.state.localeCompare(b.state));
}
export async function listStateCities(state: string) {
  return { state, cities: citiesForState(state) };
}

export async function getShop(shopId: string) {
  const cached = await cacheGet(`shop:v2:${shopId}`);
  if (cached) return cached;

  const result = await db.query(
    `SELECT ${PUBLIC_SHOP_COLUMNS}, c.name as category_name, c.slug as category_slug, (${SHOP_PIN_STATE_SQL}) AS state, u.name as owner_name,
       (SELECT COUNT(*)::int FROM products p WHERE p.shop_id = s.id AND p.is_active = true AND p.status != 'draft') as products_count
     FROM shops s
     LEFT JOIN categories c ON c.id = s.category_id
     LEFT JOIN users u ON u.id = s.owner_id
     WHERE s.id = $1`,
    [shopId]
  );
  if (!result.rowCount) throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found');

  const shopRow = result.rows[0] as { status?: string };
  if (shopRow.status === 'suspended' || shopRow.status === 'rejected') {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found');
  }

  const coupons = await db.query(
    `SELECT code, title, discount_type, discount_value, min_order, max_discount
     FROM coupons
     WHERE is_active = true AND (shop_id IS NULL OR shop_id = $1)
     ORDER BY discount_value DESC`,
    [shopId]
  );

  const shop = { ...result.rows[0], offers: coupons.rows };
  shop.state = resolveShopState(shop.city, shop.pincode);
  await cacheSet(`shop:v2:${shopId}`, shop, 300);
  return shop;
}

export async function createShop(ownerId: string, data: Record<string, unknown>) {
  // Check if owner already has a shop
  const existing = await db.query('SELECT id FROM shops WHERE owner_id = $1 LIMIT 1', [ownerId]);
  if (existing.rowCount && existing.rowCount > 0) {
    throw new AppError(409, 'SHOP_EXISTS', 'You already have a registered shop');
  }

  let categoryId = (data.category_id as string | undefined) ?? null;
  if (!categoryId && data.category) {
    const catRes = await db.query(
      'SELECT id FROM categories WHERE LOWER(slug) = LOWER($1) OR LOWER(name) = LOWER($1) LIMIT 1',
      [String(data.category)]
    );
    categoryId = (catRes.rows[0]?.id as string | undefined) ?? null;
  }

  const result = await db.query(
    `INSERT INTO shops (owner_id, name, category_id, phone, address, city, pincode,
       lat, lng, open_time, close_time, has_delivery, has_pickup, photo_url,
       gstin, pan_number, aadhaar_number, bank_account, ifsc_code, description, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,'pending')
     RETURNING *`,
    [
      ownerId,
      data.name,
      categoryId,
      data.phone ?? null,
      data.address ?? null,
      data.city ?? 'Mumbai',
      data.pincode ?? null,
      data.lat ?? null,
      data.lng ?? null,
      data.open_time ?? '09:30',
      data.close_time ?? '21:30',
      data.has_delivery ?? true,
      data.has_pickup ?? true,
      data.photo_url ?? null,
      data.gstin ?? null,
      data.pan_number ?? null,
      data.aadhaar_number ?? null,
      data.bank_account ?? null,
      data.ifsc_code ?? null,
      data.description ?? null,
    ]
  );

  // Promote user to seller if currently shopper and issue fresh access token
  const updatedUser = await db.query(
    `UPDATE users SET role = 'seller' WHERE id = $1 AND role = 'shopper' RETURNING id, role`,
    [ownerId]
  );
  const accessToken = updatedUser.rowCount
    ? signAccessToken({ id: ownerId, role: 'seller' })
    : undefined;

  await cacheDel('admin:dashboard:stats');

  fireAndForget(
    (async () => {
      const ownerRes = await db.query('SELECT name, email FROM users WHERE id = $1', [ownerId]);
      const owner = ownerRes.rows[0] as { name?: string; email?: string } | undefined;
      const shopName = String(data.name ?? 'Your shop');

      sendShopApplicationReceivedEmail({
        to: owner?.email,
        ownerName: owner?.name,
        shopName,
      });
      await createNotification({
        userId: ownerId,
        type: 'shop_application_submitted',
        payload: {
          title: 'Shop application submitted',
          message: `${shopName} is pending admin approval.`,
          href: '/seller/verification',
        },
      });
      const admins = await notifyAdmins({
        type: 'new_shop_application',
        payload: {
          title: 'New shop awaiting approval',
          message: `${shopName} (${String(data.city ?? 'India')}) applied to sell.`,
          shopId: result.rows[0].id,
          href: '/admin/approvals',
        },
      });
      for (const admin of admins) {
        sendAdminNewShopAlertEmail({
          to: admin.email,
          shopName,
          ownerName: owner?.name,
          ownerEmail: owner?.email,
          city: String(data.city ?? ''),
        });
      }
    })(),
    'createShop.notify'
  );

  return { ...result.rows[0], ...(accessToken ? { accessToken } : {}) };
}

export async function updateShop(shopId: string, ownerId: string, data: Record<string, unknown>) {
  const existing = await db.query('SELECT owner_id FROM shops WHERE id = $1', [shopId]);
  if (!existing.rowCount) throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found');
  if (existing.rows[0].owner_id !== ownerId) throw new AppError(403, 'FORBIDDEN', 'Not your shop');

  const allowed = [
    'name', 'phone', 'address', 'city', 'pincode', 'open_time', 'close_time',
    'has_delivery', 'has_pickup', 'photo_url', 'description',
  ];
  const fields: string[] = [];
  const values: unknown[] = [];
  let i = 1;
  for (const key of allowed) {
    if (data[key] !== undefined) { fields.push(`${key} = $${i++}`); values.push(data[key]); }
  }
  if (!fields.length) throw new AppError(400, 'NO_FIELDS', 'Nothing to update');
  values.push(shopId);
  const result = await db.query(
    `UPDATE shops SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
    values
  );
  await cacheDel(`shop:v2:${shopId}`);
  return result.rows[0];
}

export async function getShopProducts(shopId: string, query: Request['query']) {
  const { page, limit, offset } = parsePagination(query);
  const { category, q, sort = 'created_at' } = query;

    const conditions: string[] = [
    `p.shop_id = $1`,
    `p.is_active = true`,
    `p.status != 'draft'`,
    `EXISTS (SELECT 1 FROM shops sx WHERE sx.id = p.shop_id AND sx.status = 'approved')`,
  ];
  const values: unknown[] = [shopId];
  let idx = 2;

  if (q && String(q).trim()) {
    conditions.push(`p.name ILIKE $${idx++}`);
    values.push(`%${String(q).trim()}%`);
  }
  if (category && String(category) !== 'all') {
    const categoryIds = await resolveCategoryAndChildren(String(category));
    if (categoryIds) {
      conditions.push(`p.category_id = ANY($${idx++}::uuid[])`);
      values.push(categoryIds);
    }
  }

  const sortMap: Record<string, string> = {
    price_asc: 'p.price ASC',
    price_desc: 'p.price DESC',
    rating: 'p.rating DESC',
    created_at: 'p.created_at DESC',
  };
  const orderBy = sortMap[sort as string] ?? 'p.created_at DESC';
  const where = conditions.join(' AND ');

  const [data, count] = await Promise.all([
    db.query(
      `SELECT p.*, s.name as shop_name, c.name as category_name, c.slug as category_slug
       FROM products p
       LEFT JOIN shops s ON s.id = p.shop_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ${where}
       ORDER BY ${orderBy}
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    ),
    db.query(
      `SELECT COUNT(*) FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE ${where}`,
      values
    ),
  ]);

  return {
    products: data.rows,
    meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit),
  };
}

export async function getShopReviews(shopId: string, query: Request['query']) {
  const { page, limit, offset } = parsePagination(query);
  const [data, count] = await Promise.all([
    db.query(
      `SELECT r.*, u.name as user_name, u.avatar_url
       FROM reviews r JOIN users u ON u.id = r.user_id
       WHERE r.shop_id = $1 ORDER BY r.created_at DESC LIMIT $2 OFFSET $3`,
      [shopId, limit, offset]
    ),
    db.query('SELECT COUNT(*) FROM reviews WHERE shop_id = $1', [shopId]),
  ]);
  return {
    reviews: data.rows,
    meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit),
  };
}
