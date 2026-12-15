import { db } from '../../config/db';
import { cacheGet, cacheSet, cacheDel } from '../../config/redis';
import { parsePagination, buildMeta } from '../../utils/pagination';
import { AppError } from '../../middleware/errorHandler';
import type { Request } from 'express';

export async function getDashboard() {
  const cached = await cacheGet('admin:dashboard:stats');
  if (cached) return cached;

  const [gmv, commission, shops, pendingShops, shoppers, orders, flagged, monthly, catDist, topShops] =
    await Promise.all([
      db.query(`SELECT COALESCE(SUM(total),0) as total_gmv FROM orders WHERE status != 'cancelled'`),
      db.query(`SELECT COALESCE(SUM(oi.price * oi.quantity * s.commission_rate / 100), 0) as total_commission
                FROM order_items oi JOIN orders o ON o.id = oi.order_id
                JOIN shops s ON s.id = oi.shop_id WHERE o.status != 'cancelled'`),
      db.query(`SELECT COUNT(*) FROM shops WHERE status = 'approved'`),
      db.query(`SELECT COUNT(*) FROM shops WHERE status = 'pending'`),
      db.query(`SELECT COUNT(*) FROM users WHERE role = 'shopper'`),
      db.query(`SELECT COUNT(*) FROM orders`),
      db.query(`SELECT COUNT(*) FROM products WHERE is_flagged = true`),
      db.query(`SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YY') as month,
                  COALESCE(SUM(total), 0) as gmv, COUNT(*)::int as orders
                FROM orders WHERE status != 'cancelled'
                GROUP BY DATE_TRUNC('month', created_at)
                ORDER BY DATE_TRUNC('month', created_at) ASC LIMIT 12`),
      db.query(`SELECT c.name, COUNT(p.id)::int as value
                FROM categories c
                LEFT JOIN products p ON p.category_id = c.id AND p.is_active = true
                GROUP BY c.id, c.name
                ORDER BY value DESC LIMIT 6`),
      db.query(`SELECT s.id, s.name, s.city, s.rating, s.commission_rate, c.name as category_name,
                  COALESCE(SUM(oi.price * oi.quantity), 0) as revenue,
                  COUNT(DISTINCT oi.order_id)::int as orders_count
                FROM shops s
                LEFT JOIN categories c ON c.id = s.category_id
                LEFT JOIN order_items oi ON oi.shop_id = s.id
                WHERE s.status = 'approved'
                GROUP BY s.id, c.name
                ORDER BY revenue DESC, s.rating DESC LIMIT 5`),
    ]);

  const stats = {
    total_gmv: Number(gmv.rows[0].total_gmv),
    total_commission: Number(commission.rows[0].total_commission),
    active_shops: parseInt(shops.rows[0].count as string, 10),
    pending_shops: parseInt(pendingShops.rows[0].count as string, 10),
    total_shoppers: parseInt(shoppers.rows[0].count as string, 10),
    total_orders: parseInt(orders.rows[0].count as string, 10),
    flagged_products: parseInt(flagged.rows[0].count as string, 10),
    monthly_chart: monthly.rows,
    category_distribution: catDist.rows,
    top_shops: topShops.rows,
  };

  await cacheSet('admin:dashboard:stats', stats, 60);
  return stats;
}

export async function getAllShops(query: Request['query']) {
  const { page, limit, offset } = parsePagination(query);
  const { status, q } = query;

  const conditions: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (status && status !== 'all') {
    conditions.push(`s.status = $${idx++}`);
    values.push(status);
  }
  if (q && String(q).trim()) {
    conditions.push(`(s.name ILIKE $${idx} OR u.name ILIKE $${idx} OR COALESCE(s.city, '') ILIKE $${idx})`);
    values.push(`%${String(q).trim()}%`);
    idx++;
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [data, count] = await Promise.all([
    db.query(
      `SELECT s.*, u.name as owner_name, u.email as owner_email, u.phone as owner_phone,
         c.name as category_name,
         (SELECT COUNT(*)::int FROM products p WHERE p.shop_id = s.id AND p.is_active = true) as products_count
       FROM shops s
       JOIN users u ON u.id = s.owner_id
       LEFT JOIN categories c ON c.id = s.category_id
       ${where}
       ORDER BY s.created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    ),
    db.query(`SELECT COUNT(*) FROM shops s JOIN users u ON u.id = s.owner_id ${where}`, values),
  ]);
  return { shops: data.rows, meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit) };
}

export async function approveShop(shopId: string) {
  await db.query(`UPDATE shops SET status = 'approved' WHERE id = $1`, [shopId]);
  await Promise.all([cacheDel(`shop:${shopId}`), cacheDel('admin:dashboard:stats')]);
}

export async function rejectShop(shopId: string) {
  await db.query(`UPDATE shops SET status = 'rejected' WHERE id = $1`, [shopId]);
  await Promise.all([cacheDel(`shop:${shopId}`), cacheDel('admin:dashboard:stats')]);
}

export async function suspendShop(shopId: string) {
  await db.query(`UPDATE shops SET status = 'suspended' WHERE id = $1`, [shopId]);
  await Promise.all([cacheDel(`shop:${shopId}`), cacheDel('admin:dashboard:stats')]);
}

export async function getAllUsers(query: Request['query']) {
  const { page, limit, offset } = parsePagination(query);
  const { role, status, q } = query;

  const conditions: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (role && role !== 'all') {
    conditions.push(`role = $${idx++}`);
    values.push(role);
  }
  if (status === 'active' || status === 'blocked') {
    conditions.push(`is_active = $${idx++}`);
    values.push(status === 'active');
  }
  if (q && String(q).trim()) {
    conditions.push(`(name ILIKE $${idx} OR COALESCE(email, '') ILIKE $${idx} OR COALESCE(phone, '') ILIKE $${idx})`);
    values.push(`%${String(q).trim()}%`);
    idx++;
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [data, count] = await Promise.all([
    db.query(
      `SELECT id, name, email, phone, role, is_active, created_at FROM users ${where}
       ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    ),
    db.query(`SELECT COUNT(*) FROM users ${where}`, values),
  ]);
  return { users: data.rows, meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit) };
}

export async function toggleBanUser(userId: string) {
  const res = await db.query(
    'UPDATE users SET is_active = NOT is_active WHERE id = $1 RETURNING id, is_active',
    [userId]
  );
  return res.rows[0];
}

export async function getFlaggedProducts(query: Request['query']) {
  const { page, limit, offset } = parsePagination(query);
  const showAll = query.all === 'true';
  const where = showAll ? '' : 'WHERE p.is_flagged = true';

  const [data, count] = await Promise.all([
    db.query(
      `SELECT p.*, s.name as shop_name, c.name as category_name
       FROM products p
       LEFT JOIN shops s ON s.id = p.shop_id
       LEFT JOIN categories c ON c.id = p.category_id
       ${where}
       ORDER BY p.is_flagged DESC, p.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    ),
    db.query(`SELECT COUNT(*) FROM products p ${where}`),
  ]);
  return { products: data.rows, meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit) };
}

export async function moderateProduct(productId: string, action: 'approve' | 'remove' | 'flag') {
  if (action === 'approve') {
    await db.query(`UPDATE products SET is_flagged = false, is_active = true, status = 'active' WHERE id = $1`, [productId]);
  } else if (action === 'flag') {
    await db.query(`UPDATE products SET is_flagged = true, status = 'under_review' WHERE id = $1`, [productId]);
  } else {
    await db.query(`UPDATE products SET is_active = false, is_flagged = false, status = 'draft' WHERE id = $1`, [productId]);
  }
  await Promise.all([cacheDel('admin:dashboard:stats'), cacheDel('products:trending:all')]);
}

export async function getAllOrders(query: Request['query']) {
  const { page, limit, offset } = parsePagination(query);
  const { status, q } = query;

  const conditions: string[] = [];
  const values: unknown[] = [];
  if (status === 'live') {
    conditions.push(`o.status::text = ANY($${values.length + 1}::text[])`);
    values.push(['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery']);
  } else if (status && status !== 'all') {
    conditions.push(`o.status = $${values.length + 1}`);
    values.push(status);
  }
  if (q && String(q).trim()) {
    conditions.push(`(o.id::text ILIKE $${values.length + 1} OR u.name ILIKE $${values.length + 1} OR COALESCE(u.phone, '') ILIKE $${values.length + 1})`);
    values.push(`%${String(q).trim()}%`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const idx = values.length;

  const [data, count] = await Promise.all([
    db.query(
      `SELECT o.*, u.name as shopper_name, u.phone as shopper_phone,
         (SELECT COUNT(*)::int FROM order_items WHERE order_id = o.id) as item_count
       FROM orders o
       JOIN users u ON u.id = o.shopper_id
       ${where}
       ORDER BY o.created_at DESC LIMIT $${idx + 1} OFFSET $${idx + 2}`,
      [...values, limit, offset]
    ),
    db.query(`SELECT COUNT(*) FROM orders o ${where}`, values),
  ]);
  return { orders: data.rows, meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit) };
}

export async function getCommission() {
  const result = await db.query(
    `SELECT s.id, s.name, s.commission_rate, c.name as category_name
     FROM shops s LEFT JOIN categories c ON c.id = s.category_id
     WHERE s.status = $1 ORDER BY s.name`,
    ['approved']
  );
  return result.rows;
}

export async function updateCommission(shopId: string, rate: number) {
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
    throw new AppError(400, 'INVALID_COMMISSION_RATE', 'Commission rate must be between 0 and 100');
  }
  await db.query('UPDATE shops SET commission_rate = $1 WHERE id = $2', [rate, shopId]);
  await Promise.all([cacheDel(`shop:${shopId}`), cacheDel('admin:dashboard:stats')]);
}

export async function getPayouts(query: Request['query']) {
  const { page, limit, offset } = parsePagination(query);
  const [data, count] = await Promise.all([
    db.query(
      'SELECT p.*, s.name as shop_name FROM payouts p JOIN shops s ON s.id = p.shop_id ORDER BY p.created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    ),
    db.query('SELECT COUNT(*) FROM payouts'),
  ]);
  return { payouts: data.rows, meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit) };
}

export async function processPayouts() {
  await db.query(`UPDATE payouts SET status = 'processed', processed_at = NOW() WHERE status = 'pending'`);
}
