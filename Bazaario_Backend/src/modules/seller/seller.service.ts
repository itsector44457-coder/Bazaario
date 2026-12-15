import { db } from '../../config/db';
import { cacheDel } from '../../config/redis';
import { AppError } from '../../middleware/errorHandler';
import { parsePagination, buildMeta } from '../../utils/pagination';
import { notifyUser } from '../../socket/index';
import type { Request } from 'express';

async function getSellerShop(sellerId: string) {
  const result = await db.query(
    'SELECT id, name, status, commission_rate FROM shops WHERE owner_id = $1 ORDER BY created_at DESC LIMIT 1',
    [sellerId]
  );
  if (!result.rowCount) throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found for this seller');
  return result.rows[0] as { id: string; name: string; status: string; commission_rate: number };
}

export async function getDashboard(sellerId: string) {
  const shop = await getSellerShop(sellerId);

  const [orders, revenue, pending, products] = await Promise.all([
    db.query('SELECT COUNT(DISTINCT order_id) FROM order_items WHERE shop_id = $1', [shop.id]),
    db.query(
      `SELECT COALESCE(SUM(oi.price * oi.quantity), 0) as total
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       WHERE oi.shop_id = $1 AND o.payment_status = 'paid'`,
      [shop.id]
    ),
    db.query(
      `SELECT COUNT(DISTINCT oi.order_id) FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE oi.shop_id = $1 AND o.status IN ('placed', 'confirmed')`,
      [shop.id]
    ),
    db.query(
      `SELECT COUNT(*)::int as total_products,
         COUNT(*) FILTER (WHERE status = 'active' AND is_active = true)::int as active_products,
         COUNT(*) FILTER (WHERE stock_count <= 3 AND stock_count > 0)::int as low_stock_count
       FROM products WHERE shop_id = $1`,
      [shop.id]
    ),
  ]);

  return {
    shop,
    total_orders: parseInt(orders.rows[0].count as string, 10),
    total_revenue: Number(revenue.rows[0].total),
    pending_orders: parseInt(pending.rows[0].count as string, 10),
    ...(products.rows[0] as Record<string, number>),
  };
}

export async function getSellerProducts(sellerId: string, query: Request['query']) {
  const shop = await getSellerShop(sellerId);
  const { page, limit, offset } = parsePagination(query);
  const { status, q, category, sort = 'newest' } = query;

  const conditions: string[] = ['p.shop_id = $1'];
  const values: unknown[] = [shop.id];
  let idx = 2;

  if (status && status !== 'all') {
    if (status === 'active') {
      conditions.push(`p.status IN ('active', 'low_stock') AND p.stock_count > 0`);
    } else if (status === 'out_of_stock') {
      conditions.push(`(p.status = 'out_of_stock' OR p.stock_count = 0)`);
    } else if (status === 'under_review') {
      conditions.push(`(p.status = 'under_review' OR p.is_flagged = true)`);
    } else {
      conditions.push(`p.status = $${idx++}`);
      values.push(status);
    }
  }
  if (q && String(q).trim()) {
    conditions.push(`(p.name ILIKE $${idx} OR COALESCE(p.sku, '') ILIKE $${idx})`);
    values.push(`%${String(q).trim()}%`);
    idx++;
  }
  if (category && category !== 'all' && category !== 'All categories') {
    conditions.push(`(LOWER(c.name) = LOWER($${idx}) OR LOWER(c.slug) = LOWER($${idx}))`);
    values.push(String(category));
    idx++;
  }

  const sortMap: Record<string, string> = {
    newest: 'p.created_at DESC',
    price_asc: 'p.price ASC',
    price_desc: 'p.price DESC',
    stock_asc: 'p.stock_count ASC',
  };
  const orderBy = sortMap[sort as string] ?? 'p.created_at DESC';
  const where = conditions.join(' AND ');

  const [data, count, summaryRes] = await Promise.all([
    db.query(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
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
    db.query(
      `SELECT
         COUNT(*)::int as all,
         COUNT(*) FILTER (WHERE status = 'active')::int as active,
         COUNT(*) FILTER (WHERE status = 'draft')::int as draft,
         COUNT(*) FILTER (WHERE status = 'out_of_stock' OR stock_count = 0)::int as out_of_stock,
         COUNT(*) FILTER (WHERE status = 'low_stock' OR (stock_count > 0 AND stock_count <= 3))::int as low_stock,
         COUNT(*) FILTER (WHERE status = 'under_review' OR is_flagged = true)::int as under_review
       FROM products WHERE shop_id = $1`,
      [shop.id]
    ),
  ]);

  return {
    products: data.rows,
    counts: summaryRes.rows[0],
    meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit),
  };
}

export async function bulkUpdateStock(sellerId: string, productIds: string[], stockCount: number) {
  const shop = await getSellerShop(sellerId);
  if (!Array.isArray(productIds) || productIds.length === 0) {
    throw new AppError(400, 'NO_PRODUCTS', 'Select at least one product');
  }

  const qty = Math.max(0, Math.round(Number(stockCount) || 0));
  const newStatus = qty === 0 ? 'out_of_stock' : qty <= 3 ? 'low_stock' : 'active';

  const res = await db.query(
    `UPDATE products
     SET stock_count = $1, in_stock = $2, status = $3
     WHERE shop_id = $4 AND id = ANY($5::uuid[])
     RETURNING id`,
    [qty, qty > 0, newStatus, shop.id, productIds]
  );

  await cacheDel('products:trending:all');
  return { updated_count: res.rowCount ?? 0 };
}

export async function getSellerOrders(sellerId: string, query: Request['query']) {
  const shop = await getSellerShop(sellerId);
  const { page, limit, offset } = parsePagination(query);
  const { status } = query;

  const conditions = ['oi.shop_id = $1'];
  const values: unknown[] = [shop.id];
  let idx = 2;
  if (status && status !== 'all') {
    conditions.push(`o.status = $${idx++}`);
    values.push(status);
  }

  const [data, count] = await Promise.all([
    db.query(
      `SELECT o.id, o.status, o.created_at, o.total, o.subtotal, o.payment_status, o.payment_method,
         o.address_snapshot,
         u.name as shopper_name, u.phone as shopper_phone, u.email as shopper_email,
         json_agg(oi.*) as items
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN users u ON u.id = o.shopper_id
       WHERE ${conditions.join(' AND ')}
       GROUP BY o.id, u.name, u.phone, u.email
       ORDER BY o.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    ),
    db.query(
      `SELECT COUNT(DISTINCT o.id) FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE ${conditions.join(' AND ')}`,
      values
    ),
  ]);

  return {
    orders: data.rows,
    meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit),
  };
}

export async function updateOrderStatus(orderId: string, sellerId: string, status: string) {
  const shop = await getSellerShop(sellerId);
  const allowed = ['confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];
  if (!allowed.includes(status)) throw new AppError(400, 'INVALID_STATUS', 'Invalid order status');

  const check = await db.query(
    'SELECT o.id, o.shopper_id FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE o.id = $1 AND oi.shop_id = $2',
    [orderId, shop.id]
  );
  if (!check.rowCount) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');

  const paymentStatusClause = status === 'delivered' ? `, payment_status = 'paid'` : '';
  const result = await db.query(
    `UPDATE orders SET status = $1 ${paymentStatusClause} WHERE id = $2 RETURNING *`,
    [status, orderId]
  );

  notifyUser(check.rows[0].shopper_id as string, 'order_status_updated', {
    orderId,
    status,
  });
  return result.rows[0];
}

export async function getEarnings(sellerId: string) {
  const shop = await getSellerShop(sellerId);

  const [monthly, summaryRes, payoutsRes] = await Promise.all([
    db.query(
      `SELECT
         DATE_TRUNC('month', o.created_at) as month,
         COALESCE(SUM(oi.price * oi.quantity), 0) as revenue,
         COALESCE(SUM(oi.price * oi.quantity * s.commission_rate / 100), 0) as commission,
         COALESCE(SUM(oi.price * oi.quantity * (1 - s.commission_rate / 100)), 0) as net_payout
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN shops s ON s.id = oi.shop_id
       WHERE oi.shop_id = $1 AND o.status != 'cancelled'
       GROUP BY DATE_TRUNC('month', o.created_at)
       ORDER BY month DESC LIMIT 12`,
      [shop.id]
    ),
    db.query(
      `SELECT
         COALESCE(SUM(oi.price * oi.quantity), 0) as gross_revenue,
         COALESCE(SUM(oi.price * oi.quantity * s.commission_rate / 100), 0) as total_commission,
         COALESCE(SUM(oi.price * oi.quantity * (1 - s.commission_rate / 100)), 0) as net_earnings,
         COALESCE(SUM(CASE WHEN o.payment_status = 'paid' THEN oi.price * oi.quantity * (1 - s.commission_rate / 100) ELSE 0 END), 0) as settled_earnings
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN shops s ON s.id = oi.shop_id
       WHERE oi.shop_id = $1 AND o.status != 'cancelled'`,
      [shop.id]
    ),
    db.query(
      `SELECT * FROM payouts WHERE shop_id = $1 ORDER BY created_at DESC LIMIT 20`,
      [shop.id]
    ),
  ]);

  return {
    commission_rate: shop.commission_rate,
    summary: summaryRes.rows[0],
    monthly: monthly.rows,
    payouts: payoutsRes.rows,
  };
}

export async function getSettings(sellerId: string) {
  const result = await db.query(
    `SELECT s.*, c.name as category_name
     FROM shops s LEFT JOIN categories c ON c.id = s.category_id
     WHERE s.owner_id = $1 ORDER BY s.created_at DESC LIMIT 1`,
    [sellerId]
  );
  if (!result.rowCount) throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found');
  return result.rows[0];
}

export async function updateSettings(sellerId: string, data: Record<string, unknown>) {
  const shop = await getSellerShop(sellerId);
  const allowed = [
    'name', 'phone', 'address', 'city', 'pincode',
    'open_time', 'close_time', 'has_delivery', 'has_pickup',
    'photo_url', 'description', 'gstin', 'bank_account', 'ifsc_code',
  ];
  const fields: string[] = [];
  const values: unknown[] = [];
  let i = 1;
  for (const key of allowed) {
    if (data[key] !== undefined) { fields.push(`${key} = $${i++}`); values.push(data[key]); }
  }
  if (!fields.length) throw new AppError(400, 'NO_FIELDS', 'Nothing to update');
  values.push(shop.id);
  const result = await db.query(
    `UPDATE shops SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
    values
  );
  await cacheDel(`shop:${shop.id}`);
  return result.rows[0];
}

export async function uploadVerification(sellerId: string, docType: string, fileUrl: string) {
  const shop = await getSellerShop(sellerId);
  const result = await db.query(
    `INSERT INTO kyc_documents (shop_id, doc_type, file_url, status)
     VALUES ($1, $2, $3, 'pending')
     ON CONFLICT (shop_id, doc_type) DO UPDATE SET file_url = EXCLUDED.file_url, status = 'pending'
     RETURNING *`,
    [shop.id, docType, fileUrl]
  );
  return result.rows[0];
}
