import { db } from '../../config/db';
import { cacheDel } from '../../config/redis';
import { AppError } from '../../middleware/errorHandler';
import { uploadPrivateToCloudinary, uploadToCloudinary } from '../../middleware/upload';
import { parsePagination, buildMeta } from '../../utils/pagination';
import { slugify, resolveCategoryAndChildren } from '../../utils/categories';
import { invalidateCategoryCaches } from '../categories/categories.service';
import { fireAndForget, sendOrderStatusBuyerEmail } from '../../services/email.service';
import { createNotification } from '../notifications/notifications.service';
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

  const [orders, revenue, pending, products, statusCountsRes, lowStockRes] = await Promise.all([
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
    // Real status breakdown across ALL of the shop's orders (dashboard donut).
    db.query(
      `SELECT o.status, COUNT(DISTINCT o.id)::int as c
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       WHERE oi.shop_id = $1
       GROUP BY o.status`,
      [shop.id]
    ),
    db.query(
      `SELECT id, name, stock_count, images[1] as image
       FROM products
       WHERE shop_id = $1 AND stock_count > 0 AND stock_count <= 3 AND is_active = true
       ORDER BY stock_count ASC, name ASC
       LIMIT 5`,
      [shop.id]
    ),
  ]);

  const byStatus = Object.fromEntries(
    (statusCountsRes.rows as Array<{ status: string; c: number }>).map((r) => [r.status, Number(r.c)])
  );
  const statusCounts = {
    pending: (byStatus.placed ?? 0) + (byStatus.confirmed ?? 0),
    in_progress:
      (byStatus.packed ?? 0) + (byStatus.shipped ?? 0) + (byStatus.out_for_delivery ?? 0),
    delivered: byStatus.delivered ?? 0,
    cancelled: byStatus.cancelled ?? 0,
  };

  return {
    shop,
    total_orders: parseInt(orders.rows[0].count as string, 10),
    total_revenue: Number(revenue.rows[0].total),
    pending_orders: parseInt(pending.rows[0].count as string, 10),
    ...(products.rows[0] as Record<string, number>),
    status_counts: statusCounts,
    low_stock_products: lowStockRes.rows,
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
    const categoryIds = await resolveCategoryAndChildren(String(category));
    if (categoryIds) {
      conditions.push(`p.category_id = ANY($${idx++}::uuid[])`);
      values.push(categoryIds);
    }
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

  const shopperId = check.rows[0].shopper_id as string;
  fireAndForget(
    (async () => {
      const buyerRes = await db.query('SELECT name, email FROM users WHERE id = $1', [shopperId]);
      const buyer = buyerRes.rows[0] as { name?: string; email?: string } | undefined;
      const shortId = `#${orderId.slice(0, 8).toUpperCase()}`;
      const statusLabel = status.replace(/_/g, ' ');

      await createNotification({
        userId: shopperId,
        type: 'order_status_updated',
        payload: {
          title: `Order ${shortId}: ${statusLabel}`,
          message: `${shop.name} updated your order status to ${statusLabel}.`,
          orderId,
          status,
          href: `/order-tracking?id=${orderId}`,
        },
      });
      sendOrderStatusBuyerEmail({
        to: buyer?.email,
        buyerName: buyer?.name,
        orderId,
        shopName: shop.name,
        status,
      });
    })(),
    'updateOrderStatus.notify'
  );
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
    'photo_url', 'description', 'gstin', 'bank_account', 'ifsc_code', 'category_id', 'lat', 'lng',
  ];

  if (data.category_id !== undefined && data.category_id !== null && data.category_id !== '') {
    const catRes = await db.query('SELECT id FROM categories WHERE id = $1', [data.category_id]);
    if (!catRes.rowCount) {
      throw new AppError(400, 'INVALID_CATEGORY', 'Selected category does not exist');
    }
  }
  if (data.lat !== undefined && data.lat !== null) {
    const lat = Number(data.lat);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      throw new AppError(400, 'INVALID_LATITUDE', 'Invalid latitude');
    }
    data.lat = lat;
  }
  if (data.lng !== undefined && data.lng !== null) {
    const lng = Number(data.lng);
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      throw new AppError(400, 'INVALID_LONGITUDE', 'Invalid longitude');
    }
    data.lng = lng;
  }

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
  await cacheDel(`shop:v2:${shop.id}`);
  return result.rows[0];
}

export async function getVerificationDocuments(sellerId: string) {
  const shop = await getSellerShop(sellerId);
  const result = await db.query(
    `SELECT doc_type, status, created_at
     FROM kyc_documents
     WHERE shop_id = $1
     ORDER BY doc_type ASC`,
    [shop.id]
  );
  return result.rows;
}

export async function uploadVerification(
  sellerId: string,
  docType: string,
  file?: Express.Multer.File
) {
  const allowedTypes = ['shop_front', 'pan_card', 'aadhaar_card', 'bank_proof'];
  if (!allowedTypes.includes(docType)) {
    throw new AppError(400, 'INVALID_DOCUMENT_TYPE', 'Document type is not supported');
  }
  if (!file) throw new AppError(400, 'FILE_REQUIRED', 'Choose an image to upload');

  const uploaded = docType === 'shop_front'
    ? {
        fileUrl: await uploadToCloudinary(file.buffer, file.originalname, file.mimetype),
        publicId: null,
      }
    : await uploadPrivateToCloudinary(file.buffer, file.mimetype);

  const shop = await getSellerShop(sellerId);
  const result = await db.query(
    `INSERT INTO kyc_documents (shop_id, doc_type, file_url, cloudinary_public_id, status)
     VALUES ($1, $2, $3, $4, 'pending')
     ON CONFLICT (shop_id, doc_type)
     DO UPDATE SET file_url = EXCLUDED.file_url,
                   cloudinary_public_id = EXCLUDED.cloudinary_public_id,
                   status = 'pending'
     RETURNING *`,
    [shop.id, docType, uploaded.fileUrl, uploaded.publicId]
  );
  if (docType === 'shop_front') {
    await db.query('UPDATE shops SET photo_url = $1 WHERE id = $2', [uploaded.fileUrl, shop.id]);
  }
  await cacheDel(`shop:v2:${shop.id}`);
  return result.rows[0];
}

// ─── Seller-owned subcategories ────────────────────────────────────────────────
// Platform categories are admin-managed. Sellers build their own subcategory
// layer under a platform category and reuse it while listing products.

export async function getSellerCategories(sellerId: string) {
  const [platform, own] = await Promise.all([
    db.query(
      `SELECT c.id, c.name, c.slug, c.icon_name, c.sort_order,
         (SELECT COUNT(*)::int FROM categories sc WHERE sc.parent_id = c.id AND sc.is_active = true) as sub_count
       FROM categories c
       WHERE c.parent_id IS NULL AND c.is_active = true
       ORDER BY c.sort_order ASC, c.name ASC`
    ),
    db.query(
      `SELECT c.id, c.name, c.slug, c.icon_name, c.parent_id, c.created_at,
         p.name as parent_name,
         (SELECT COUNT(*)::int FROM products pr WHERE pr.category_id = c.id AND pr.is_active = true) as product_count
       FROM categories c
       JOIN categories p ON p.id = c.parent_id
       WHERE c.owner_id = $1
       ORDER BY c.created_at DESC`,
      [sellerId]
    ),
  ]);
  return { platform: platform.rows, subcategories: own.rows };
}

async function uniqueCategorySlug(base: string): Promise<string> {
  let candidate = base;
  let suffix = 2;
  for (;;) {
    const exists = await db.query('SELECT id FROM categories WHERE slug = $1', [candidate]);
    if (!exists.rowCount) return candidate;
    candidate = `${base}-${suffix++}`;
  }
}

export async function createSubcategory(
  sellerId: string,
  data: { parent_id?: string; name?: string; icon_name?: string; description?: string }
) {
  await getSellerShop(sellerId);

  const name = String(data.name ?? '').trim();
  if (name.length < 2) throw new AppError(400, 'INVALID_NAME', 'Subcategory name must be at least 2 characters');

  const parentResult = await db.query(
    'SELECT id, slug FROM categories WHERE id = $1 AND parent_id IS NULL AND is_active = true',
    [String(data.parent_id ?? '')]
  );
  const parent = parentResult.rows[0] as { id: string; slug: string } | undefined;
  if (!parent) {
    throw new AppError(400, 'INVALID_PARENT', 'Choose a valid platform category to place this subcategory under');
  }

  const duplicate = await db.query(
    'SELECT id FROM categories WHERE parent_id = $1 AND owner_id = $2 AND LOWER(name) = LOWER($3)',
    [parent.id, sellerId, name]
  );
  if (duplicate.rowCount) {
    throw new AppError(409, 'SUBCATEGORY_EXISTS', 'You already created a subcategory with this name');
  }

  const baseSlug = slugify(`${parent.slug} ${name}`);
  const slug = await uniqueCategorySlug(baseSlug || `sub-${Date.now()}`);

  const result = await db.query(
    `INSERT INTO categories (name, slug, icon_name, description, parent_id, owner_id, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, 'seller') RETURNING *`,
    [name, slug, data.icon_name || 'tag', data.description ?? null, parent.id, sellerId]
  );

  await invalidateCategoryCaches();
  await cacheDel('category:list:v2');
  return result.rows[0];
}

export async function deleteSubcategory(sellerId: string, subcategoryId: string) {
  const existing = await db.query(
    'SELECT id FROM categories WHERE id = $1 AND owner_id = $2 AND parent_id IS NOT NULL',
    [subcategoryId, sellerId]
  );
  if (!existing.rowCount) throw new AppError(404, 'SUBCATEGORY_NOT_FOUND', 'Subcategory not found or not yours');

  const usage = await db.query(
    'SELECT COUNT(*)::int as products FROM products WHERE category_id = $1 AND is_active = true',
    [subcategoryId]
  );
  if (((usage.rows[0] as { products: number }).products ?? 0) > 0) {
    throw new AppError(409, 'SUBCATEGORY_IN_USE', 'Move or remove the products filed under this subcategory first');
  }

  const result = await db.query('DELETE FROM categories WHERE id = $1 RETURNING id', [subcategoryId]);
  if (!result.rowCount) throw new AppError(404, 'SUBCATEGORY_NOT_FOUND', 'Subcategory not found');

  await invalidateCategoryCaches();
  return { deleted: true };
}

export async function requestPayout(sellerId: string) {
  const shop = await getSellerShop(sellerId);
  const rate = Number(shop.commission_rate ?? 0);

  // Eligible delivered+paid orders not yet included in any payout
  const eligible = await db.query(
    `SELECT o.id, COALESCE(SUM(oi.price * oi.quantity), 0) as gross
     FROM orders o
     JOIN order_items oi ON oi.order_id = o.id
     WHERE oi.shop_id = $1
       AND o.status = 'delivered'
       AND o.payment_status = 'paid'
       AND NOT EXISTS (
         SELECT 1 FROM payout_order_map pom WHERE pom.order_id = o.id
       )
     GROUP BY o.id`,
    [shop.id]
  );

  if (!eligible.rowCount) {
    throw new AppError(400, 'NO_ELIGIBLE_ORDERS', 'No delivered & paid orders available for payout');
  }

  let gross = 0;
  for (const r of eligible.rows as { gross: string }[]) gross += Number(r.gross);
  const commission = (gross * rate) / 100;
  const net = gross - commission;

  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const payoutRes = await client.query(
      `INSERT INTO payouts (shop_id, amount, commission, net, status)
       VALUES ($1, $2, $3, $4, 'pending') RETURNING *`,
      [shop.id, gross, commission, net]
    );
    const payoutId = (payoutRes.rows[0] as { id: string }).id;
    for (const r of eligible.rows as { id: string }[]) {
      await client.query(
        `INSERT INTO payout_order_map (payout_id, order_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [payoutId, r.id]
      );
    }
    await client.query('COMMIT');
    return payoutRes.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
