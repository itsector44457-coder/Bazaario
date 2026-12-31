import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { v2 as cloudinary } from 'cloudinary';
import { db } from '../../config/db';
import { env, isConfiguredSecret } from '../../config/env';
import { cacheGet, cacheSet, cacheDel } from '../../config/redis';
import { parsePagination, buildMeta } from '../../utils/pagination';
import { resolveShopState } from '../../utils/geo';
import { AppError } from '../../middleware/errorHandler';
import { createSignedPrivateImageUrl } from '../../middleware/upload';
import {
  fireAndForget,
  sendPayoutProcessedEmail,
  sendProductModerationEmail,
  sendShopStatusEmail,
  sendSellerConversionEmail,
  sendDocumentRequiredEmail,
} from '../../services/email.service';
import { revokeUserSessions } from '../auth/auth.service';
import { createNotification } from '../notifications/notifications.service';
import type { Request } from 'express';
import Razorpay from 'razorpay';

export async function getDashboard() {
  const cached = await cacheGet('admin:dashboard:stats');
  if (cached) return cached;

  const [gmv, commission, shops, pendingShops, shoppers, orders, flagged, monthly, catDist, topShops, pendingPayouts] =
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
      db.query(`SELECT COALESCE(pc.name, c.name) as name, COUNT(p.id)::int as value
                FROM products p
                JOIN categories c ON c.id = p.category_id
                LEFT JOIN categories pc ON pc.id = c.parent_id
                WHERE p.is_active = true
                GROUP BY COALESCE(pc.name, c.name)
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
      db.query(`SELECT COUNT(*)::int as pending_count,
                       COALESCE(SUM(net), 0) as pending_amount
                FROM payouts WHERE status = 'pending'`),
    ]);

  const stats = {
    total_gmv: Number(gmv.rows[0].total_gmv),
    total_commission: Number(commission.rows[0].total_commission),
    active_shops: parseInt(shops.rows[0].count as string, 10),
    pending_shops: parseInt(pendingShops.rows[0].count as string, 10),
    total_shoppers: parseInt(shoppers.rows[0].count as string, 10),
    total_orders: parseInt(orders.rows[0].count as string, 10),
    flagged_products: parseInt(flagged.rows[0].count as string, 10),
    pending_payouts: (pendingPayouts.rows[0] as { pending_count: number }).pending_count,
    pending_payouts_amount: Number((pendingPayouts.rows[0] as { pending_amount: string | number }).pending_amount),
    monthly_chart: monthly.rows,
    category_distribution: catDist.rows,
    top_shops: topShops.rows,
  };

  await cacheSet('admin:dashboard:stats', stats, 60);
  return stats;
}

interface RawVerificationDocument {
  id: string;
  doc_type: string;
  file_url: string;
  status: string;
  created_at?: string;
  cloudinary_public_id?: string | null;
}

function serializeVerificationDocuments(documents: RawVerificationDocument[] | null | undefined) {
  return (documents ?? []).map((document) => {
    const { cloudinary_public_id: publicId, ...safeDocument } = document;
    if (publicId) {
      try {
        return {
          ...safeDocument,
          file_url: createSignedPrivateImageUrl(publicId),
          preview_unavailable: false,
        };
      } catch {
        return {
          ...safeDocument,
          file_url: null,
          preview_unavailable: true,
        };
      }
    }
    return {
      ...safeDocument,
      file_url: document.doc_type === 'shop_front' ? document.file_url : null,
      preview_unavailable: document.doc_type !== 'shop_front',
    };
  });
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
    conditions.push(`(s.name ILIKE $${idx} OR u.name ILIKE $${idx} OR COALESCE(s.city, '') ILIKE $${idx} OR COALESCE(u.email, '') ILIKE $${idx} OR COALESCE(s.gstin, '') ILIKE $${idx} OR COALESCE(s.pan_number, '') ILIKE $${idx})`);
    values.push(`%${String(q).trim()}%`);
    idx++;
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [data, count] = await Promise.all([
    db.query(
      `SELECT s.*, u.name as owner_name, u.email as owner_email, u.phone as owner_phone,
         u.avatar_url as owner_avatar, u.is_active as owner_is_active, u.created_at as owner_created_at,
         c.name as category_name, c.slug as category_slug,
         COALESCE(
           (SELECT json_agg(json_build_object(
              'id', d.id, 'doc_type', d.doc_type, 'file_url', d.file_url, 'status', d.status,
              'created_at', d.created_at,
              'cloudinary_public_id', COALESCE(NULLIF(d.cloudinary_public_id, ''), NULLIF(d.public_id, ''))
            ) ORDER BY d.created_at ASC)
            FROM kyc_documents d WHERE d.shop_id = s.id),
           '[]'::json
         ) as verification_documents,
         (SELECT COUNT(*)::int FROM kyc_documents d WHERE d.shop_id = s.id) as docs_count,
         (SELECT COUNT(*)::int FROM kyc_documents d WHERE d.shop_id = s.id AND d.status = 'approved') as verified_docs_count,
         (SELECT COUNT(*)::int FROM products p WHERE p.shop_id = s.id AND p.is_active = true) as products_count,
         (SELECT COUNT(*)::int FROM products p WHERE p.shop_id = s.id) as total_products_count,
         (SELECT COUNT(DISTINCT oi.order_id)::int FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.shop_id = s.id) as orders_count,
         (SELECT COALESCE(SUM(oi.price * oi.quantity), 0) FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.shop_id = s.id AND o.status != 'cancelled') as total_revenue
       FROM shops s
       JOIN users u ON u.id = s.owner_id
       LEFT JOIN categories c ON c.id = s.category_id
       ${where}
       ORDER BY s.created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    ),
    db.query(`SELECT COUNT(*) FROM shops s JOIN users u ON u.id = s.owner_id ${where}`, values),
  ]);
  const shops = data.rows.map((shop) => ({
    ...shop,
    verification_documents: serializeVerificationDocuments(
      shop.verification_documents as RawVerificationDocument[]
    ),
  }));
  return { shops, meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit) };
}

export async function updateShopLocation(shopId: string, data: Record<string, unknown>) {
  const fields: string[] = [];
  const values: unknown[] = [];
  let i = 1;
  const pushField = (column: string, value: unknown) => {
    fields.push(`${column} = $${i++}`);
    values.push(value);
  };

  if (data.city !== undefined) {
    const city = String(data.city ?? '').trim();
    if (!city) throw new AppError(400, 'INVALID_CITY', 'City is required');
    pushField('city', city);
  }
  if (data.pincode !== undefined) {
    const pincode = String(data.pincode ?? '').trim();
    if (pincode && !/^\d{6}$/.test(pincode)) {
      throw new AppError(400, 'INVALID_PINCODE', 'Pincode must be 6 digits');
    }
    pushField('pincode', pincode || null);
  }
  if (data.lat !== undefined) {
    if (data.lat === null) {
      pushField('lat', null);
    } else {
      const lat = Number(data.lat);
      if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
        throw new AppError(400, 'INVALID_LATITUDE', 'Invalid latitude');
      }
      pushField('lat', lat);
    }
  }
  if (data.lng !== undefined) {
    if (data.lng === null) {
      pushField('lng', null);
    } else {
      const lng = Number(data.lng);
      if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
        throw new AppError(400, 'INVALID_LONGITUDE', 'Invalid longitude');
      }
      pushField('lng', lng);
    }
  }
  if (!fields.length) throw new AppError(400, 'NO_LOCATION_FIELDS', 'No location fields provided');

  values.push(shopId);
  const res = await db.query(
    `UPDATE shops SET ${fields.join(', ')} WHERE id = $${i} RETURNING city, pincode, lat, lng`,
    values
  );
  if (!res.rowCount) throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found');
  const row = res.rows[0] as { city: string | null; pincode: string | null; lat: number | null; lng: number | null };
  return {
    shop_id: shopId,
    city: row.city,
    pincode: row.pincode,
    lat: row.lat,
    lng: row.lng,
    state: resolveShopState(row.city, row.pincode),
  };
}

export async function getShopDetail(shopId: string) {
  const shopRes = await db.query(
    `SELECT s.*, u.name as owner_name, u.email as owner_email, u.phone as owner_phone,
       u.avatar_url as owner_avatar, u.is_active as owner_is_active, u.created_at as owner_created_at,
       c.name as category_name, c.slug as category_slug
     FROM shops s
     JOIN users u ON u.id = s.owner_id
     LEFT JOIN categories c ON c.id = s.category_id
     WHERE s.id = $1`,
    [shopId]
  );
  if (!shopRes.rowCount) throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found');
  const shopRow = shopRes.rows[0];
  shopRow.state = resolveShopState(shopRow.city, shopRow.pincode);

  const [docsRes, statsRes, payoutStatsRes, productsRes, ordersRes, payoutsRes, reviewsRes] = await Promise.all([
    db.query(
      `SELECT id, doc_type, file_url, status, created_at,
         COALESCE(NULLIF(cloudinary_public_id, ''), NULLIF(public_id, '')) as cloudinary_public_id
       FROM kyc_documents
       WHERE shop_id = $1
       ORDER BY created_at ASC`,
      [shopId]
    ),
    db.query(
      `SELECT
         (SELECT COUNT(*)::int FROM products p WHERE p.shop_id = $1) as total_products,
         (SELECT COUNT(*)::int FROM products p WHERE p.shop_id = $1 AND p.is_active = true) as active_products,
         (SELECT COUNT(*)::int FROM products p WHERE p.shop_id = $1 AND p.is_flagged = true) as flagged_products,
         (SELECT COUNT(DISTINCT oi.order_id)::int FROM order_items oi WHERE oi.shop_id = $1) as total_orders,
         (SELECT COUNT(DISTINCT oi.order_id)::int FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.shop_id = $1 AND o.status = 'delivered') as delivered_orders,
         (SELECT COUNT(DISTINCT oi.order_id)::int FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.shop_id = $1 AND o.status = 'cancelled') as cancelled_orders,
         (SELECT COALESCE(SUM(oi.price * oi.quantity), 0) FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.shop_id = $1 AND o.status != 'cancelled') as gross_revenue,
         (SELECT COUNT(*)::int FROM reviews r WHERE r.shop_id = $1) as reviews_count,
         (SELECT COALESCE(AVG(r.rating), 0) FROM reviews r WHERE r.shop_id = $1) as avg_rating`,
      [shopId]
    ),
    db.query(
      `SELECT
         COALESCE(SUM(net) FILTER (WHERE status = 'pending'), 0) as pending_payout,
         COALESCE(SUM(net) FILTER (WHERE status = 'processed'), 0) as settled_payout
       FROM payouts WHERE shop_id = $1`,
      [shopId]
    ),
    db.query(
      `SELECT p.id, p.name, p.price, p.original_price, p.stock_count, p.in_stock, p.status,
         p.is_active, p.is_flagged, p.images, p.sku, p.rating, p.reviews_count, p.created_at,
         c.name as category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.shop_id = $1
       ORDER BY p.is_flagged DESC, p.created_at DESC
       LIMIT 50`,
      [shopId]
    ),
    db.query(
      `SELECT o.id, o.status, o.payment_status, o.payment_method, o.created_at,
         u.name as shopper_name, u.phone as shopper_phone, u.email as shopper_email,
         COALESCE(SUM(oi.price * oi.quantity), 0) as shop_subtotal,
         SUM(oi.quantity)::int as item_count,
         json_agg(json_build_object(
           'id', oi.id, 'name', oi.name, 'price', oi.price, 'quantity', oi.quantity, 'image_url', oi.image_url
         ) ORDER BY oi.created_at ASC) as items
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN users u ON u.id = o.shopper_id
       WHERE oi.shop_id = $1
       GROUP BY o.id, u.name, u.phone, u.email
       ORDER BY o.created_at DESC
       LIMIT 25`,
      [shopId]
    ),
    db.query(
      `SELECT id, amount, commission, net, status, processed_at, created_at
       FROM payouts
       WHERE shop_id = $1
       ORDER BY created_at DESC
       LIMIT 25`,
      [shopId]
    ),
    db.query(
      `SELECT r.id, r.rating, r.comment, r.created_at,
         u.name as user_name, u.avatar_url as user_avatar,
         p.name as product_name
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       LEFT JOIN products p ON p.id = r.product_id
       WHERE r.shop_id = $1
       ORDER BY r.created_at DESC
       LIMIT 25`,
      [shopId]
    ),
  ]);

  const verification_documents = serializeVerificationDocuments(
    docsRes.rows as RawVerificationDocument[]
  );
  const rawStats = statsRes.rows[0] as Record<string, string | number>;
  const grossRevenue = Number(rawStats.gross_revenue ?? 0);
  const commissionRate = Number(shopRow.commission_rate ?? 0);
  const totalCommission = (grossRevenue * commissionRate) / 100;
  const netEarnings = grossRevenue - totalCommission;
  const payoutStats = payoutStatsRes.rows[0] as { pending_payout: number | string; settled_payout: number | string };

  return {
    shop: {
      ...shopRow,
      verification_documents,
    },
    verification_documents,
    stats: {
      total_products: Number(rawStats.total_products ?? 0),
      active_products: Number(rawStats.active_products ?? 0),
      flagged_products: Number(rawStats.flagged_products ?? 0),
      total_orders: Number(rawStats.total_orders ?? 0),
      delivered_orders: Number(rawStats.delivered_orders ?? 0),
      cancelled_orders: Number(rawStats.cancelled_orders ?? 0),
      gross_revenue: grossRevenue,
      total_commission: totalCommission,
      net_earnings: netEarnings,
      pending_payout: Number(payoutStats.pending_payout ?? 0),
      settled_payout: Number(payoutStats.settled_payout ?? 0),
      reviews_count: Number(rawStats.reviews_count ?? 0),
      avg_rating: Number(rawStats.avg_rating ?? 0),
      docs_count: verification_documents.length,
      verified_docs_count: verification_documents.filter((d) => d.status === 'approved').length,
    },
    products: productsRes.rows,
    recent_orders: ordersRes.rows,
    payouts: payoutsRes.rows,
    reviews: reviewsRes.rows,
  };
}

export async function updateShopDocumentStatus(
  shopId: string,
  docId: string,
  status: string
) {
  const allowed = ['approved', 'rejected', 'pending'];
  if (!allowed.includes(status)) {
    throw new AppError(400, 'INVALID_DOCUMENT_STATUS', 'Status must be approved, rejected, or pending');
  }

  const res = await db.query(
    `UPDATE kyc_documents
     SET status = $1
     WHERE id = $2 AND shop_id = $3
     RETURNING id, shop_id, doc_type, file_url, status, created_at,
       COALESCE(NULLIF(cloudinary_public_id, ''), NULLIF(public_id, '')) as cloudinary_public_id`,
    [status, docId, shopId]
  );
  if (!res.rowCount) {
    throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Document not found for this shop');
  }

  await cacheDel(`shop:v2:${shopId}`);

  const doc = res.rows[0] as RawVerificationDocument;
  fireAndForget(
    (async () => {
      const shopRes = await db.query('SELECT owner_id, name FROM shops WHERE id = $1', [shopId]);
      const shop = shopRes.rows[0] as { owner_id: string; name: string } | undefined;
      if (!shop) return;
      const docLabel = doc.doc_type.replace(/_/g, ' ');
      await createNotification({
        userId: shop.owner_id,
        type: 'kyc_document_reviewed',
        payload: {
          title: `Document ${status}: ${docLabel}`,
          message: `Your ${docLabel} for ${shop.name} was marked as ${status}.`,
          shopId,
          docId,
          href: '/seller/verification',
        },
      });
    })(),
    'updateShopDocumentStatus.notify'
  );

  return serializeVerificationDocuments([doc])[0];
}

async function notifyShopStatus(shopId: string, status: 'approved' | 'rejected' | 'suspended') {
  const res = await db.query(
    `SELECT s.id, s.name, s.owner_id, u.name as owner_name, u.email as owner_email
     FROM shops s JOIN users u ON u.id = s.owner_id
     WHERE s.id = $1`,
    [shopId]
  );
  const shop = res.rows[0] as
    | { id: string; name: string; owner_id: string; owner_name?: string; owner_email?: string }
    | undefined;
  if (!shop) return;

  await createNotification({
    userId: shop.owner_id,
    type: `shop_${status}`,
    payload: {
      title: `Shop ${status}: ${shop.name}`,
      message:
        status === 'approved'
          ? 'Your shop is now live! Start adding products.'
          : `Your shop status was updated to ${status}.`,
      shopId: shop.id,
      href: status === 'approved' ? '/seller/products' : '/seller/verification',
    },
  });
  sendShopStatusEmail({
    to: shop.owner_email,
    ownerName: shop.owner_name,
    shopName: shop.name,
    status,
  });
}

// In-app only notification — used by approveShop which sends its own email with temp password
async function notifyShopStatusOnly(shopId: string, status: 'approved' | 'rejected' | 'suspended') {
  const res = await db.query(
    `SELECT s.id, s.name, s.owner_id FROM shops s WHERE s.id = $1`,
    [shopId]
  );
  const shop = res.rows[0] as { id: string; name: string; owner_id: string } | undefined;
  if (!shop) return;

  await createNotification({
    userId: shop.owner_id,
    type: `shop_${status}`,
    payload: {
      title: `Shop ${status}: ${shop.name}`,
      message: status === 'approved'
        ? 'Your shop is now live! Check your email for login credentials.'
        : `Your shop status was updated to ${status}.`,
      shopId: shop.id,
      href: status === 'approved' ? '/login?role=seller' : '/seller/verification',
    },
  });
}

const KYC_DOCUMENT_LABELS: Record<string, string> = {
  shop_front: 'Shop Front Photo',
  pan_card: 'PAN Card Photo',
  aadhaar_card: 'Aadhaar Card Photo',
  bank_proof: 'Bank Proof',
};

/**
 * Super Admin requests a specific document from a shop — works for pending
 * AND already-approved shops. Marks the KYC document 'requested'; the
 * seller sees a popup in the seller panel, uploads it (status flips back
 * to 'pending' for review), and receives an email + in-app notification.
 */
export async function requestShopDocument(
  shopId: string,
  docType: string,
  message: string | undefined
) {
  if (!KYC_DOCUMENT_LABELS[docType]) {
    throw new AppError(400, 'INVALID_DOCUMENT_TYPE', 'Document type is not supported');
  }

  const shopRes = await db.query(
    `SELECT s.id, s.name AS shop_name, u.id AS owner_id, u.name AS owner_name, u.email AS owner_email
     FROM shops s
     JOIN users u ON u.id = s.owner_id
     WHERE s.id = $1`,
    [shopId]
  );
  const shop = shopRes.rows[0] as
    | { id: string; shop_name: string; owner_id: string; owner_name: string; owner_email: string }
    | undefined;
  if (!shop) throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found');

  await db.query(
    `INSERT INTO kyc_documents (shop_id, doc_type, file_url, status)
     VALUES ($1, $2, '', 'requested')
     ON CONFLICT (shop_id, doc_type)
     DO UPDATE SET status = 'requested'`,
    [shopId, docType]
  );

  const docLabel = KYC_DOCUMENT_LABELS[docType];
  fireAndForget(
    createNotification({
      userId: shop.owner_id,
      type: 'document_requested',
      payload: {
        title: 'Document required',
        message: `${shop.shop_name} ke liye ${docLabel} required hai. Seller panel se upload karein.`,
        shopId,
        docType,
        href: '/seller/verification',
      },
    }),
    'requestShopDocument.notify'
  );
  sendDocumentRequiredEmail({
    to: shop.owner_email,
    ownerName: shop.owner_name,
    shopName: shop.shop_name,
    documentLabel: docLabel,
    message,
  });

  await cacheDel(`shop:v2:${shopId}`);
  return { requested: true, doc_type: docType, shop_id: shopId };
}

export async function approveShop(shopId: string) {
  // Generate a secure 10-char temporary password
  const rawTemp = crypto.randomBytes(8).toString('base64url').slice(0, 10);
  const tempHash = await bcrypt.hash(rawTemp, 12);

  // Update shop status AND set temp password + must_change_password flag on the owner
  const result = await db.query(
    `UPDATE shops SET status = 'approved' WHERE id = $1
     RETURNING owner_id`,
    [shopId]
  );
  if (result.rowCount) {
    const ownerId = (result.rows[0] as { owner_id: string }).owner_id;
    await db.query(
      `UPDATE users
       SET password_hash = $1, must_change_password = true
       WHERE id = $2`,
      [tempHash, ownerId]
    );
    // Fetch email for the notification
    const ownerRes = await db.query(
      `SELECT u.email, u.name, s.name as shop_name
       FROM users u JOIN shops s ON s.owner_id = u.id
       WHERE u.id = $1 AND s.id = $2`,
      [ownerId, shopId]
    );
    const owner = ownerRes.rows[0] as
      | { email?: string; name?: string; shop_name?: string }
      | undefined;

    sendShopStatusEmail({
      to: owner?.email,
      ownerName: owner?.name,
      shopName: owner?.shop_name ?? '',
      status: 'approved',
      temporaryPassword: rawTemp,
      loginEmail: owner?.email,
    });
  }

  await Promise.all([cacheDel(`shop:v2:${shopId}`), cacheDel('admin:dashboard:stats')]);

  // Also send in-app notification (without exposing temp password)
  fireAndForget(notifyShopStatusOnly(shopId, 'approved'), 'approveShop.notify');
}

export async function rejectShop(shopId: string) {
  await db.query(`UPDATE shops SET status = 'rejected' WHERE id = $1`, [shopId]);
  await Promise.all([cacheDel(`shop:v2:${shopId}`), cacheDel('admin:dashboard:stats')]);
  fireAndForget(notifyShopStatus(shopId, 'rejected'), 'rejectShop.notify');
}

export async function suspendShop(shopId: string) {
  await db.query(`UPDATE shops SET status = 'suspended' WHERE id = $1`, [shopId]);
  await Promise.all([cacheDel(`shop:v2:${shopId}`), cacheDel('admin:dashboard:stats')]);
  fireAndForget(notifyShopStatus(shopId, 'suspended'), 'suspendShop.notify');
}

// ─── Admin direct creation (bypasses the KYC / approval queue) ────────────────

async function resolveAdminCategoryId(data: Record<string, unknown>): Promise<string | null> {
  const explicit = String(data.category_id ?? '').trim();
  if (explicit) {
    const byId = await db.query(
      'SELECT id FROM categories WHERE id = $1 AND is_active = true',
      [explicit]
    );
    if (byId.rowCount) return (byId.rows[0] as { id: string }).id;
  }

  const label = String(data.category ?? '').trim();
  if (label) {
    const byLabel = await db.query(
      `SELECT id FROM categories
       WHERE (LOWER(slug) = LOWER($1) OR LOWER(name) = LOWER($1)) AND is_active = true
       LIMIT 1`,
      [label]
    );
    if (byLabel.rowCount) return (byLabel.rows[0] as { id: string }).id;
  }

  return null;
}

async function resolveAdminOwnerId(adminId: string, data: Record<string, unknown>): Promise<string> {
  const explicitOwner = String(data.owner_id ?? '').trim();
  if (explicitOwner) {
    const found = await db.query('SELECT id FROM users WHERE id = $1', [explicitOwner]);
    if (found.rowCount) return (found.rows[0] as { id: string }).id;
  }

  const email = String(data.owner_email ?? '').trim().toLowerCase();
  if (email) {
    const existing = await db.query('SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1', [email]);
    if (existing.rowCount) return (existing.rows[0] as { id: string }).id;

    // No account yet — create a seller login for the shop owner (forced password reset).
    const ownerName = String(data.owner_name ?? '').trim() || email.split('@')[0];
    const rawTemp = crypto.randomBytes(8).toString('base64url').slice(0, 10);
    const tempHash = await bcrypt.hash(rawTemp, 12);
    const created = await db.query(
      `INSERT INTO users (name, email, role, password_hash, must_change_password)
       VALUES ($1, $2, 'seller', $3, true)
       RETURNING id`,
      [ownerName, email, tempHash]
    );
    return (created.rows[0] as { id: string }).id;
  }

  // Nothing supplied — the shop belongs to the admin account that created it.
  return adminId;
}

function toFiniteNumber(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Super-admin creates a shop directly. Every field except a display name is
 * optional; the shop goes live immediately with status 'approved' and no KYC
 * documents are required.
 */
export async function createShopByAdmin(adminId: string, data: Record<string, unknown>) {
  const ownerId = await resolveAdminOwnerId(adminId, data);
  const categoryId = await resolveAdminCategoryId(data);

  const result = await db.query(
    `INSERT INTO shops (owner_id, name, category_id, phone, address, city, pincode,
       lat, lng, open_time, close_time, has_delivery, has_pickup, photo_url,
       gstin, pan_number, aadhaar_number, bank_account, ifsc_code, description, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,'approved')
     RETURNING *`,
    [
      ownerId,
      String(data.name ?? '').trim() || 'New Shop',
      categoryId,
      String(data.phone ?? '').trim() || null,
      String(data.address ?? '').trim() || null,
      String(data.city ?? '').trim() || null,
      String(data.pincode ?? '').trim() || null,
      toFiniteNumber(data.lat),
      toFiniteNumber(data.lng),
      String(data.open_time ?? '').trim() || '09:30',
      String(data.close_time ?? '').trim() || '21:30',
      data.has_delivery === undefined ? true : Boolean(data.has_delivery),
      data.has_pickup === undefined ? true : Boolean(data.has_pickup),
      String(data.photo_url ?? '').trim() || null,
      String(data.gstin ?? '').trim() || null,
      String(data.pan_number ?? '').trim() || null,
      String(data.aadhaar_number ?? '').trim() || null,
      String(data.bank_account ?? '').trim() || null,
      String(data.ifsc_code ?? '').trim() || null,
      String(data.description ?? '').trim() || null,
    ]
  );

  await cacheDel('admin:dashboard:stats');
  return result.rows[0];
}

/**
 * Super-admin adds a product straight to an existing shop. No seller ownership
 * check and no approval step — the product is live immediately.
 */
export async function createProductForShopByAdmin(shopId: string, data: Record<string, unknown>) {
  const shopRes = await db.query('SELECT id FROM shops WHERE id = $1', [shopId]);
  if (!shopRes.rowCount) throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found');

  const categoryId = await resolveAdminCategoryId(data);
  const stockCount = Math.max(0, Math.trunc(Number(data.stock_count ?? 0) || 0));
  const price = Math.max(0, Number(data.price ?? 0) || 0);
  const statusInput =
    (data.status as string | undefined) ??
    (stockCount === 0 ? 'out_of_stock' : stockCount <= 3 ? 'low_stock' : 'active');
  const isActive =
    statusInput === 'draft' ? false : data.is_active === undefined ? true : Boolean(data.is_active);

  const result = await db.query(
    `INSERT INTO products (
       shop_id, name, description, price, original_price, category_id,
       stock_count, in_stock, images, features, tag, sku, brand, status,
       variants, specs, fulfillment, is_featured, delivery_eta, is_active
     )
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb,$16::jsonb,$17::jsonb,$18,$19,$20)
     RETURNING *`,
    [
      shopId,
      String(data.name ?? '').trim() || 'New Product',
      String(data.description ?? '').trim() || null,
      price,
      toFiniteNumber(data.original_price),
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
      JSON.stringify(
        data.fulfillment ?? { homeDelivery: true, storePickup: true, cod: true, returns: true }
      ),
      Boolean(data.is_featured ?? false),
      data.delivery_eta ?? '30-45 mins',
      isActive,
    ]
  );

  await Promise.all([
    cacheDel('products:trending:all'),
    cacheDel('products:deals:all:20'),
    cacheDel('products:deals:all:10'),
  ]);
  return result.rows[0];
}

export async function getAllUsers(query: Request['query']) {
  const { page, limit, offset } = parsePagination(query);
  const { role, status, q } = query;

  const conditions: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (role && role !== 'all') {
    conditions.push(`u.role = $${idx++}`);
    values.push(role);
  }
  if (status === 'active' || status === 'blocked') {
    conditions.push(`u.is_active = $${idx++}`);
    values.push(status === 'active');
  }
  if (q && String(q).trim()) {
    conditions.push(`(u.name ILIKE $${idx} OR COALESCE(u.email, '') ILIKE $${idx} OR COALESCE(u.phone, '') ILIKE $${idx})`);
    values.push(`%${String(q).trim()}%`);
    idx++;
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [data, count] = await Promise.all([
    db.query(
      `SELECT
         u.id, u.name, u.email, u.phone, u.role, u.is_active,
         u.must_change_password,
         (SELECT MAX(n.created_at) FROM notifications n
           WHERE n.type = 'seller_conversion_requested'
             AND n.payload->>'userId' = u.id::text
             AND n.created_at > NOW() - INTERVAL '30 days') AS seller_requested_at,
         u.email_verified, u.created_at,
         -- for sellers: attach shop info
         s.id as shop_id, s.name as shop_name, s.status as shop_status,
         s.city as shop_city,
         -- order count
         (SELECT COUNT(*)::int FROM orders o WHERE o.shopper_id = u.id) as orders_count
       FROM users u
       LEFT JOIN shops s ON s.owner_id = u.id
       ${where}
       ORDER BY u.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    ),
    db.query(`SELECT COUNT(*) FROM users u ${where}`, values),
  ]);
  return { users: data.rows, meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit) };
}

export async function getUserDetail(userId: string) {
  const userRes = await db.query(
    `SELECT
       u.id, u.name, u.email, u.phone, u.role, u.is_active,
       u.must_change_password, u.email_verified, u.email_verified_at,
       u.created_at, u.google_id,
       -- activity log (last 20 from audit_logs if exists, else empty)
       s.id as shop_id, s.name as shop_name, s.status as shop_status,
       s.city as shop_city, s.phone as shop_phone,
       s.commission_rate as shop_commission_rate,
       s.created_at as shop_created_at,
       s.subscription_active as shop_subscription_active
     FROM users u
     LEFT JOIN shops s ON s.owner_id = u.id
     WHERE u.id = $1`,
    [userId]
  );
  if (!userRes.rowCount) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  const user = userRes.rows[0] as Record<string, unknown>;

  // Recent orders (shopper)
  const ordersRes = await db.query(
    `SELECT id, status, total, payment_method, payment_status, created_at
     FROM orders WHERE shopper_id = $1
     ORDER BY created_at DESC LIMIT 10`,
    [userId]
  );

  // Password activity log
  const pwdLogRes = await db.query(
    `SELECT action, created_at, ip_address, user_agent
     FROM user_activity_log
     WHERE user_id = $1 AND action IN ('password_changed','password_reset','temp_password_issued')
     ORDER BY created_at DESC LIMIT 20`,
    [userId]
  ).catch(() => ({ rows: [] })); // table may not exist in all envs

  // Subscription (sellers)
  const subRes = await db.query(
    `SELECT ss.id, ss.razorpay_order_id, ss.amount, ss.status, ss.created_at,
            sp.name as plan_name, sp.price as plan_price
     FROM seller_subscriptions ss
     JOIN subscription_plans sp ON sp.id = ss.plan_id
     WHERE ss.seller_id = $1
     ORDER BY ss.created_at DESC LIMIT 5`,
    [userId]
  ).catch(() => ({ rows: [] }));

  return {
    ...user,
    recent_orders: ordersRes.rows,
    password_activity: pwdLogRes.rows,
    subscriptions: subRes.rows,
  };
}

const cloudinaryConfigured =
  isConfiguredSecret(env.CLOUDINARY_CLOUD_NAME) &&
  isConfiguredSecret(env.CLOUDINARY_API_KEY) &&
  isConfiguredSecret(env.CLOUDINARY_API_SECRET);

function cloudinaryPublicIdFromUrl(url: string): string | null {
  try {
    const u = new URL(url);
    const pathname = u.pathname;
    const uploadIdx = pathname.indexOf('/upload/');
    if (uploadIdx === -1) return null;
    let after = pathname.slice(uploadIdx + 8);
    after = after.replace(/^v\d+\//, '');
    const lastDot = after.lastIndexOf('.');
    if (lastDot !== -1) after = after.slice(0, lastDot);
    return after || null;
  } catch {
    return null;
  }
}

async function destroyCloudinaryImage(publicId: string) {
  if (!cloudinaryConfigured || !publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch {
    // non-fatal
  }
}

export async function deleteUser(userId: string) {
  // Prevent deleting admin accounts
  const userRes = await db.query('SELECT role FROM users WHERE id = $1', [userId]);
  if (!userRes.rowCount) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  const user = userRes.rows[0] as { role: string };
  if (user.role === 'admin') {
    throw new AppError(403, 'CANNOT_DELETE_ADMIN', 'Admin accounts cannot be deleted');
  }

  // Collect shop IDs for cache invalidation before cascade delete
  const shopIds: string[] = [];
  const shopRes = await db.query('SELECT id FROM shops WHERE owner_id = $1', [userId]);
  for (const row of shopRes.rows) {
    shopIds.push((row as { id: string }).id);
  }

  // Collect Cloudinary public IDs for cleanup before cascade delete removes rows
  const publicIds: string[] = [];

  // User avatar
  const avatarRes = await db.query('SELECT avatar_url FROM users WHERE id = $1', [userId]);
  const avatarUrl = avatarRes.rows[0]?.avatar_url as string | null;
  if (avatarUrl && avatarUrl.includes('cloudinary.com')) {
    const pid = cloudinaryPublicIdFromUrl(avatarUrl);
    if (pid) publicIds.push(pid);
  }

  // Shops owned by user + photos, kyc docs, products, rental items
  for (const shopId of shopIds) {
    const photoRes = await db.query('SELECT photo_url FROM shops WHERE id = $1', [shopId]);
    const photoUrl = photoRes.rows[0]?.photo_url as string | null;
    if (photoUrl && photoUrl.includes('cloudinary.com')) {
      const pid = cloudinaryPublicIdFromUrl(photoUrl);
      if (pid) publicIds.push(pid);
    }

    // KYC documents
    const kycRes = await db.query(
      `SELECT cloudinary_public_id, public_id, file_url FROM kyc_documents WHERE shop_id = $1`,
      [shopId]
    );
    for (const doc of kycRes.rows) {
      const d = doc as { cloudinary_public_id: string | null; public_id: string | null; file_url: string | null };
      const pid = d.cloudinary_public_id || d.public_id;
      if (pid) publicIds.push(pid);
      else if (d.file_url && d.file_url.includes('cloudinary.com')) {
        const p2 = cloudinaryPublicIdFromUrl(d.file_url);
        if (p2) publicIds.push(p2);
      }
    }

    // Products images
    const productsRes = await db.query(`SELECT images FROM products WHERE shop_id = $1`, [shopId]);
    for (const p of productsRes.rows) {
      const images = (p as { images: string[] }).images ?? [];
      for (const url of images) {
        if (url && url.includes('cloudinary.com')) {
          const pid = cloudinaryPublicIdFromUrl(url);
          if (pid) publicIds.push(pid);
        }
      }
    }

    // Rental items images
    const rentalRes = await db.query(`SELECT images FROM rental_items WHERE shop_id = $1`, [shopId]);
    for (const r of rentalRes.rows) {
      const images = (r as { images: string[] }).images ?? [];
      for (const url of images) {
        if (url && url.includes('cloudinary.com')) {
          const pid = cloudinaryPublicIdFromUrl(url);
          if (pid) publicIds.push(pid);
        }
      }
    }
  }

  // Delete seller_subscriptions first (seller_id FK has no ON DELETE CASCADE)
  await db.query(`DELETE FROM seller_subscriptions WHERE seller_id = $1`, [userId]);

  // Hard delete user — ON DELETE CASCADE handles shops, addresses, reviews,
  // cart, messages, rental_cart, rental_orders, wishlists, notifications,
  // orders (+ order_items, payout_order_map), and shop-cascaded data.
  await db.query(`DELETE FROM users WHERE id = $1`, [userId]);

  // Clean up Cloudinary images
  if (cloudinaryConfigured && publicIds.length > 0) {
    await Promise.all(publicIds.map(pid => destroyCloudinaryImage(pid)));
  }

  // Invalidate cache
  for (const shopId of shopIds) {
    await cacheDel(`shop:v2:${shopId}`);
  }
  await cacheDel('admin:dashboard:stats');
  await cacheDel('products:trending:all');

  return { deleted: true };
}

export async function toggleBanUser(userId: string) {
  const res = await db.query(
    'UPDATE users SET is_active = NOT is_active WHERE id = $1 RETURNING id, is_active',
    [userId]
  );
  return res.rows[0];
}


/**
 * Convert a Shopper account into a Seller account (admin-initiated).
 * Role changes to 'seller', a temporary password is generated and emailed
 * (same pattern as shop approval — password change is forced on first
 * login), and all existing sessions are revoked. The seller then completes
 * the standard shop registration form; approval follows the usual flow.
 */
export async function convertUserToSeller(userId: string) {
  const res = await db.query(
    'SELECT id, name, email, role, is_active FROM users WHERE id = $1',
    [userId]
  );
  const user = res.rows[0] as
    | { id: string; name: string; email: string; role: string; is_active: boolean }
    | undefined;
  if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  if (user.role === 'seller') {
    throw new AppError(409, 'ALREADY_SELLER', 'This user is already a seller');
  }
  if (user.role === 'admin') {
    throw new AppError(400, 'CANNOT_CONVERT_ADMIN', 'Admin accounts cannot be converted');
  }
  if (!user.is_active) {
    throw new AppError(400, 'USER_BLOCKED', 'This user is blocked. Unblock them first, then convert.');
  }

  const shopRes = await db.query('SELECT id FROM shops WHERE owner_id = $1 LIMIT 1', [userId]);
  if (shopRes.rowCount) {
    throw new AppError(409, 'SHOP_EXISTS', 'This user already owns a shop');
  }

  // Temporary password (same pattern as shop approval).
  const rawTemp = crypto.randomBytes(8).toString('base64url').slice(0, 10);
  const tempHash = await bcrypt.hash(rawTemp, 12);

  const updated = await db.query(
    `UPDATE users
     SET role = 'seller', password_hash = $1, must_change_password = true
     WHERE id = $2 AND role = 'shopper'
     RETURNING id, name, email, role`,
    [tempHash, userId]
  );
  if (!updated.rowCount) {
    throw new AppError(409, 'ALREADY_SELLER', 'This user is already a seller');
  }

  await revokeUserSessions(userId);
  await cacheDel('admin:dashboard:stats');

  sendSellerConversionEmail({
    to: user.email,
    userName: user.name,
    temporaryPassword: rawTemp,
    loginEmail: user.email,
  });

  return updated.rows[0];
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

  fireAndForget(
    (async () => {
      const prodRes = await db.query(
        `SELECT p.name, s.name as shop_name, s.owner_id, u.name as owner_name, u.email as owner_email
         FROM products p
         JOIN shops s ON s.id = p.shop_id
         JOIN users u ON u.id = s.owner_id
         WHERE p.id = $1`,
        [productId]
      );
      const row = prodRes.rows[0] as
        | { name: string; shop_name: string; owner_id: string; owner_name?: string; owner_email?: string }
        | undefined;
      if (!row) return;
      await createNotification({
        userId: row.owner_id,
        type: 'product_moderated',
        payload: {
          title: `Product ${action}: ${row.name}`,
          message: `Moderation updated "${row.name}" (${action}).`,
          productId,
          href: '/seller/products',
        },
      });
      sendProductModerationEmail({
        to: row.owner_email,
        sellerName: row.owner_name,
        shopName: row.shop_name,
        productName: row.name,
        action,
      });
    })(),
    'moderateProduct.notify'
  );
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

export async function updateOrderStatus(orderId: string, status: string) {
  const allowed = ['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];
  if (!allowed.includes(status)) throw new AppError(400, 'INVALID_STATUS', 'Invalid order status');
  const paymentStatusClause = status === 'delivered' ? `, payment_status = 'paid'` : '';
  const result = await db.query(
    `UPDATE orders SET status = $1 ${paymentStatusClause} WHERE id = $2 RETURNING *`,
    [status, orderId]
  );
  if (!result.rowCount) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  return result.rows[0];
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
  await Promise.all([cacheDel(`shop:v2:${shopId}`), cacheDel('admin:dashboard:stats')]);
}

export async function getPayouts(query: Request['query']) {
  const { page, limit, offset } = parsePagination(query);
  const { status, q } = query;

  const conditions: string[] = [];
  const values: unknown[] = [];
  let idx = 1;
  if (status && status !== 'all') {
    conditions.push(`p.status = $${idx++}`);
    values.push(status);
  }
  if (q && String(q).trim()) {
    conditions.push(`(s.name ILIKE $${idx} OR COALESCE(s.city, '') ILIKE $${idx})`);
    values.push(`%${String(q).trim()}%`);
    idx++;
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [data, count] = await Promise.all([
    db.query(
      `SELECT p.*, s.name as shop_name, s.city as shop_city, s.commission_rate
       FROM payouts p JOIN shops s ON s.id = p.shop_id
       ${where}
       ORDER BY p.created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    ),
    db.query(`SELECT COUNT(*) FROM payouts p JOIN shops s ON s.id = p.shop_id ${where}`, values),
  ]);
  return { payouts: data.rows, meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit) };
}

// ─── Razorpay Payments (Super Admin history + live detail) ────────────────────

function getRazorpayClient(): Razorpay | null {
  if (!isConfiguredSecret(env.RAZORPAY_KEY_ID) || !isConfiguredSecret(env.RAZORPAY_KEY_SECRET)) {
    return null;
  }
  return new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET });
}

function paiseToRupees(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n / 100 : 0;
}

function summarizeInstrument(payment: Record<string, any>): string | null {
  const method = String(payment.method ?? '');
  if (method === 'upi') {
    const vpa = (payment.vpa as string) || (payment.upi as Record<string, any> | undefined)?.vpa;
    return vpa ? `UPI • ${vpa}` : 'UPI';
  }
  if (method === 'card') {
    const card = (payment.card as Record<string, any>) ?? {};
    const network = String(card.network || card.brand || card.type || 'Card');
    return card.last4 ? `${network} •••• ${card.last4}` : network;
  }
  if (method === 'netbanking') {
    return payment.bank ? `NetBanking • ${payment.bank}` : 'NetBanking';
  }
  if (method === 'wallet') {
    return payment.wallet ? `Wallet • ${payment.wallet}` : 'Wallet';
  }
  if (method === 'emi') return 'EMI';
  if (method === 'paylater') return 'Pay Later';
  return method || null;
}

function mapRazorpayPayment(payment: unknown) {
  const p = (payment ?? {}) as Record<string, any>;
  return {
    id: (p.id as string) ?? '',
    status: (p.status as string) ?? '',
    method: (p.method as string) ?? '',
    amount: paiseToRupees(p.amount),
    fee: paiseToRupees(p.fee),
    tax: paiseToRupees(p.tax),
    currency: (p.currency as string) ?? 'INR',
    captured: Boolean(p.captured),
    refundStatus: (p.refund_status as string | null) ?? null,
    amountRefunded: paiseToRupees(p.amount_refunded),
    createdAt: p.created_at ? new Date(Number(p.created_at) * 1000).toISOString() : null,
    email: (p.email as string | null) ?? null,
    contact: (p.contact as string | null) ?? null,
    orderId: (p.order_id as string | null) ?? null,
    instrumentLabel: summarizeInstrument(p),
    errorCode: (p.error_code as string | null) ?? null,
    errorDescription: (p.error_description as string | null) ?? null,
  };
}

// NOTE: orders has no razorpay_payment_id column — order payment IDs are
// resolved live from Razorpay (orders.fetchPayments) in getPaymentDetail.
// seller_subscriptions DO store razorpay_payment_id, so those come from DB.
// payment_status on orders is an ENUM while seller_subscriptions.status
// is VARCHAR — in UNION ALL both sides are cast ::text so Postgres can
// resolve a common type (enum vs varchar does not match implicitly).
const PAYMENTS_CTE = `
  WITH all_payments AS (
    SELECT NULL::text AS payment_id,
           o.razorpay_order_id AS razorpay_order_id,
           'order' AS source,
           o.id AS ref_id,
           o.total::float8 AS amount,
           CASE o.payment_status
             WHEN 'paid' THEN 'paid'
             WHEN 'failed' THEN 'failed'
             WHEN 'refunded' THEN 'refunded'
             ELSE 'pending'
           END AS status,
           o.payment_status::text AS raw_status,
           u.name AS customer_name,
           u.email AS customer_email,
           NULL::text AS shop_name,
           o.created_at
    FROM orders o
    LEFT JOIN users u ON u.id = o.shopper_id
    WHERE o.razorpay_order_id IS NOT NULL
    UNION ALL
    SELECT ss.razorpay_payment_id,
           ss.razorpay_order_id,
           'subscription',
           ss.id,
           COALESCE(ss.amount, 0)::float8,
           CASE WHEN ss.status = 'paid' THEN 'paid'
                WHEN ss.status = 'failed' THEN 'failed'
                ELSE 'pending' END,
           ss.status,
           u.name,
           u.email,
           s.name,
           ss.created_at
    FROM seller_subscriptions ss
    LEFT JOIN users u ON u.id = ss.seller_id
    LEFT JOIN shops s ON s.id = ss.shop_id
    WHERE ss.razorpay_order_id IS NOT NULL
  )`;

/**
 * Full Razorpay payment history for Super Admin: every order + subscription
 * payment attempt from our own DB (source of truth for amounts/status),
 * with summary aggregates for the active filters.
 */
export async function getPayments(query: Request['query']) {
  const { page, limit, offset } = parsePagination(query);
  const { from, to, status, source, q } = query as Record<string, unknown>;

  const where: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (source === 'order' || source === 'subscription') {
    where.push(`source = $${idx++}`);
    values.push(source);
  }
  if (typeof status === 'string' && ['paid', 'failed', 'refunded', 'pending'].includes(status)) {
    where.push(`status = $${idx++}`);
    values.push(status);
  }
  if (typeof from === 'string' && from) {
    where.push(`created_at >= $${idx++}::timestamptz`);
    values.push(from);
  }
  if (typeof to === 'string' && to) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      where.push(`created_at < ($${idx++}::date + 1)`);
    } else {
      where.push(`created_at <= $${idx++}::timestamptz`);
    }
    values.push(to);
  }
  if (typeof q === 'string' && q.trim()) {
    where.push(
      `(payment_id ILIKE $${idx} OR razorpay_order_id ILIKE $${idx} OR customer_name ILIKE $${idx} OR COALESCE(customer_email, '') ILIKE $${idx})`
    );
    values.push(`%${q.trim()}%`);
    idx++;
  }
  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [dataRes, countRes, summaryRes] = await Promise.all([
    db.query(
      `${PAYMENTS_CTE} SELECT * FROM all_payments ${whereClause} ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    ),
    db.query(`${PAYMENTS_CTE} SELECT COUNT(*)::int AS total FROM all_payments ${whereClause}`, values),
    db.query(
      `${PAYMENTS_CTE} SELECT COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE status = 'paid')::int AS paid_count,
         COUNT(*) FILTER (WHERE status = 'failed')::int AS failed_count,
         COUNT(*) FILTER (WHERE status = 'refunded')::int AS refunded_count,
         COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0)::float8 AS collected
       FROM all_payments ${whereClause}`,
      values
    ),
  ]);

  return {
    payments: dataRes.rows,
    meta: buildMeta(countRes.rows[0].total as number, page, limit),
    summary: summaryRes.rows[0],
  };
}

/**
 * One payment, full detail: local DB record + live Razorpay fetch
 * (method, instrument, fee, tax, refunds, failure reason). Razorpay
 * response is cached for 10 minutes.
 */
export async function getPaymentDetail(identifier: string) {
  const isPaymentId = /^pay_[A-Za-z0-9]+$/.test(identifier);
  const isOrderId = /^order_[A-Za-z0-9]+$/.test(identifier);
  if (!isPaymentId && !isOrderId) {
    throw new AppError(
      400,
      'INVALID_PAYMENT_ID',
      'Valid Razorpay payment ID (pay_...) or order ID (order_...) required'
    );
  }

  // Local record. Orders never stored razorpay_payment_id (there is no such
  // column on orders), so order rows match by razorpay_order_id and their
  // payment_id stays NULL; subscriptions match by payment_id (pay_...) or by
  // razorpay_order_id (order_...).
  const localRes = await db.query(
    `SELECT 'order' AS source, o.id AS ref_id, o.total::float8 AS amount,
            o.payment_status::text AS status, o.razorpay_order_id,
            NULL::text AS payment_id,
            u.name AS customer_name, u.email AS customer_email,
            NULL::text AS shop_name, o.created_at
     FROM orders o
     LEFT JOIN users u ON u.id = o.shopper_id
     WHERE ${isOrderId ? 'o.razorpay_order_id = $1' : 'FALSE'}
     UNION ALL
     SELECT 'subscription', ss.id, COALESCE(ss.amount, 0)::float8, ss.status,
            ss.razorpay_order_id, ss.razorpay_payment_id, u.name, u.email,
            s.name, ss.created_at
     FROM seller_subscriptions ss
     LEFT JOIN users u ON u.id = ss.seller_id
     LEFT JOIN shops s ON s.id = ss.shop_id
     WHERE ${isOrderId ? 'ss.razorpay_order_id = $1' : 'ss.razorpay_payment_id = $1'}
     LIMIT 1`,
    [identifier]
  );
  const local = localRes.rows[0] ?? null;

  const client = getRazorpayClient();
  let razorpay: ReturnType<typeof mapRazorpayPayment> | null = null;
  let refunds: Array<{ id: string; amount: number; status: string; createdAt: string | null; reason: string | null }> =
    [];
  let razorpayError: string | null = null;

  // Resolve the Razorpay payment ID when we only have an order ID:
  // subscriptions stored it locally; orders are resolved live via
  // orders.fetchPayments (cached for 10 minutes).
  let payId: string | null = isPaymentId
    ? identifier
    : ((local?.payment_id as string | null) ?? null);

  if (!client) {
    razorpayError = 'Razorpay keys configured nahi hain (RAZORPAY_KEY_ID/SECRET missing)';
  } else {
    if (!payId && isOrderId) {
      const orderCacheKey = `admin:rzp-order-payments:${identifier}`;
      const cachedForOrder = await cacheGet<ReturnType<typeof mapRazorpayPayment>>(orderCacheKey).catch(
        () => null
      );
      if (cachedForOrder?.id) {
        razorpay = cachedForOrder;
        payId = cachedForOrder.id;
      } else {
        try {
          const res = await client.orders.fetchPayments(identifier);
          const items = Array.isArray(res?.items) ? res.items : [];
          const rank = (p: { status?: string; captured?: boolean }) =>
            p.captured ? 0 : p.status === 'authorized' ? 1 : 2;
          const best = [...items].sort(
            (a, b) => rank(a) - rank(b) || Number(b.created_at ?? 0) - Number(a.created_at ?? 0)
          )[0];
          if (best) {
            razorpay = mapRazorpayPayment(best);
            payId = razorpay.id || null;
            if (razorpay.id) {
              await cacheSet(orderCacheKey, razorpay, 600).catch(() => undefined);
              await cacheSet(`admin:rzp-payment:${razorpay.id}`, razorpay, 600).catch(() => undefined);
            }
          } else {
            razorpayError = 'Is Razorpay order par koi payment attempt nahi mila';
          }
        } catch {
          razorpayError = 'Razorpay se is payment ki detail nahi mil payi';
        }
      }
    }

    if (!razorpay && payId) {
      const cacheKey = `admin:rzp-payment:${payId}`;
      const cached = await cacheGet<ReturnType<typeof mapRazorpayPayment>>(cacheKey).catch(() => null);
      if (cached) {
        razorpay = cached;
      } else {
        try {
          const payment = await client.payments.fetch(payId);
          razorpay = mapRazorpayPayment(payment);
          await cacheSet(cacheKey, razorpay, 600).catch(() => undefined);
        } catch {
          razorpayError = 'Razorpay se is payment ki detail nahi mil payi';
        }
      }
    }

    if (razorpay && payId) {
      try {
        const refundsRes = (await (client.payments as any).fetchMultipleRefund(payId)) as Record<
          string,
          any
        >;
        const items = Array.isArray(refundsRes?.items) ? refundsRes.items : [];
        refunds = items.map((r: Record<string, any>) => ({
          id: String(r.id ?? ''),
          amount: paiseToRupees(r.amount),
          status: String(r.status ?? ''),
          createdAt: r.created_at ? new Date(Number(r.created_at) * 1000).toISOString() : null,
          reason: (r.notes?.reason as string | undefined) ?? (r.reason as string | undefined) ?? null,
        }));
      } catch {
        refunds = [];
      }
    }
  }

  if (!local && !razorpay) {
    throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment not found');
  }

  return { local, razorpay, refunds, razorpayError };
}
export async function processPayouts() {
  const result = await db.query(
    `UPDATE payouts SET status = 'processed', processed_at = NOW() WHERE status = 'pending' RETURNING id, shop_id, amount, commission, net`
  );
  await cacheDel('admin:dashboard:stats');

  const rows = result.rows as { id: string; shop_id: string; amount: number; commission: number; net: number }[];
  if (rows.length > 0) {
    fireAndForget(
      (async () => {
        for (const payout of rows) {
          const shopRes = await db.query(
            `SELECT s.name, s.owner_id, u.name as owner_name, u.email as owner_email
             FROM shops s JOIN users u ON u.id = s.owner_id
             WHERE s.id = $1`,
            [payout.shop_id]
          );
          const shop = shopRes.rows[0] as
            | { name: string; owner_id: string; owner_name?: string; owner_email?: string }
            | undefined;
          if (!shop) continue;
          await createNotification({
            userId: shop.owner_id,
            type: 'payout_processed',
            payload: {
              title: `Payout processed: ₹${Number(payout.net).toLocaleString('en-IN')}`,
              message: `Settlement for ${shop.name} has been processed.`,
              payoutId: payout.id,
              href: '/seller/earnings',
            },
          });
          sendPayoutProcessedEmail({
            to: shop.owner_email,
            sellerName: shop.owner_name,
            shopName: shop.name,
            amount: Number(payout.amount),
            commission: Number(payout.commission),
            net: Number(payout.net),
          });
        }
      })(),
      'processPayouts.notify'
    );
  }

  return { processed: true, processed_count: result.rowCount ?? 0 };
}
