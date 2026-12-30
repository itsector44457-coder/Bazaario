import { db } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { parsePagination, buildMeta } from '../../utils/pagination';
import {
  fireAndForget,
  sendOrderCancelledSellerEmail,
  sendOrderPlacedBuyerEmail,
  sendOrderPlacedSellerEmail,
} from '../../services/email.service';
import { createNotification, notifyAdmins } from '../notifications/notifications.service';
import { kvGet, kvSet } from '../../config/redis';
import type { PlaceOrderInput } from './orders.schema';
import type { Request } from 'express';

export async function placeOrder(userId: string, data: PlaceOrderInput) {
  // Idempotent replay: a retry with the same key (double-click, network
  // retry, payment-popup retry) returns the original order instead of
  // creating a duplicate and decrementing stock twice.
  const idempotencyKey = data.idempotency_key;
  if (idempotencyKey) {
    const existingOrderId = await kvGet(`orderidem:${userId}:${idempotencyKey}`);
    if (existingOrderId) {
      return getOrder(existingOrderId, userId);
    }
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    let items: {
      product_id: string;
      quantity: number;
      price: number;
      name: string;
      image: string;
      shop_id: string;
      stock_count: number;
    }[] = [];

    if (Array.isArray(data.items) && data.items.length > 0) {
      // Aggregate duplicate product lines, then lock product rows in a
      // deterministic order (FOR UPDATE) so concurrent checkouts cannot
      // oversell the same stock.
      const aggregated = new Map<string, number>();
      for (const reqItem of data.items) {
        aggregated.set(
          reqItem.product_id,
          (aggregated.get(reqItem.product_id) ?? 0) + Number(reqItem.quantity || 1)
        );
      }
      const sortedItems = [...aggregated.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
      for (const [productId, quantity] of sortedItems) {
        const prodRes = await client.query(
          `SELECT id as product_id, price, name, images[1] as image, shop_id, stock_count
           FROM products
           WHERE id = $1 AND is_active = true AND in_stock = true
           FOR UPDATE`,
          [productId]
        );
        if (prodRes.rowCount) {
          const row = prodRes.rows[0] as Omit<(typeof items)[number], 'quantity'>;
          items.push({ ...row, quantity: Math.max(1, quantity) });
        }
      }
    } else {
      const cartResult = await client.query(
        `SELECT ci.product_id, ci.quantity, p.price, p.name, p.images[1] as image, p.shop_id, p.stock_count
         FROM cart_items ci
         JOIN products p ON p.id = ci.product_id
         WHERE ci.user_id = $1 AND p.is_active = true AND p.in_stock = true
         ORDER BY ci.product_id
         FOR UPDATE OF p`,
        [userId]
      );
      items = cartResult.rows as typeof items;
    }

    if (!items.length) throw new AppError(400, 'EMPTY_CART', 'Cart is empty');

    for (const item of items) {
      if (item.stock_count < item.quantity) {
        throw new AppError(400, 'INSUFFICIENT_STOCK', `${item.name} has insufficient stock`);
      }
    }

    const subtotal = items.reduce((s, i) => s + Number(i.price) * i.quantity, 0);

    // Apply coupon if provided
    let discount = 0;
    let appliedCoupon: string | null = null;
    if (data.coupon_code && data.coupon_code.trim()) {
      const couponRes = await client.query(
        `SELECT * FROM coupons
         WHERE UPPER(code) = $1 AND is_active = true
           AND (expires_at IS NULL OR expires_at > NOW())`,
        [data.coupon_code.trim().toUpperCase()]
      );
      if (couponRes.rowCount) {
        const c = couponRes.rows[0] as {
          code: string;
          discount_type: string;
          discount_value: number;
          min_order: number;
          max_discount: number | null;
        };
        if (subtotal >= c.min_order) {
          discount =
            c.discount_type === 'percent'
              ? Math.round((subtotal * c.discount_value) / 100)
              : Number(c.discount_value);
          if (c.max_discount) discount = Math.min(discount, Number(c.max_discount));
          discount = Math.min(discount, subtotal);
          appliedCoupon = c.code;
        }
      }
    }

    const deliveryCharge = subtotal >= 499 ? 0 : 39;
    const total = Math.max(0, subtotal - discount + deliveryCharge);
    const isCod = data.payment_method.toLowerCase() === 'cod';

    const orderResult = await client.query(
      `INSERT INTO orders (
         shopper_id, status, subtotal, discount, delivery_charge, total,
         payment_method, payment_status, address_snapshot, coupon_code
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        userId,
        isCod ? 'confirmed' : 'placed',
        subtotal,
        discount,
        deliveryCharge,
        total,
        data.payment_method || 'cod',
        'pending',
        JSON.stringify(data.address_snapshot ?? {}),
        appliedCoupon,
      ]
    );
    const order = orderResult.rows[0] as { id: string };

    for (const item of items) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, shop_id, name, price, quantity, image_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [order.id, item.product_id, item.shop_id, item.name, item.price, item.quantity, item.image ?? null]
      );
      await client.query(
        `UPDATE products
         SET stock_count = GREATEST(0, stock_count - $1),
             in_stock = CASE WHEN stock_count - $1 <= 0 THEN false ELSE true END,
             status = CASE WHEN stock_count - $1 <= 0 THEN 'out_of_stock' WHEN stock_count - $1 <= 3 THEN 'low_stock' ELSE status END
         WHERE id = $2`,
        [item.quantity, item.product_id]
      );
    }

    if (!data.items?.length) {
      await client.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);
    }

    await client.query('COMMIT');

    if (idempotencyKey) {
      await kvSet(`orderidem:${userId}:${idempotencyKey}`, order.id, 24 * 60 * 60);
    }

    const fullOrder = await getOrder(order.id, userId);

    fireAndForget(
      (async () => {
        const buyerRes = await db.query('SELECT name, email, phone FROM users WHERE id = $1', [userId]);
        const buyer = buyerRes.rows[0] as { name?: string; email?: string; phone?: string } | undefined;
        const shortId = `#${order.id.slice(0, 8).toUpperCase()}`;

        await createNotification({
          userId,
          type: 'order_placed',
          payload: {
            title: `Order ${shortId} placed`,
            message: `Your order totaling ₹${total.toLocaleString('en-IN')} has been sent to the shop.`,
            orderId: order.id,
            total,
            href: `/order-tracking?id=${order.id}`,
          },
        });

        sendOrderPlacedBuyerEmail({
          to: buyer?.email,
          buyerName: buyer?.name,
          orderId: order.id,
          items,
          subtotal,
          discount,
          deliveryCharge,
          total,
          paymentMethod: data.payment_method || 'cod',
        });

        // Group items by shop and notify + email every seller!
        const byShop = new Map<string, typeof items>();
        for (const item of items) {
          const list = byShop.get(item.shop_id) ?? [];
          list.push(item);
          byShop.set(item.shop_id, list);
        }

        const addrObj = (data.address_snapshot ?? {}) as Record<string, unknown>;
        const addrText = [addrObj.address_line, addrObj.area, addrObj.city, addrObj.pincode]
          .filter(Boolean)
          .join(', ');

        for (const [shopId, shopItems] of byShop.entries()) {
          const shopRes = await db.query(
            `SELECT s.id, s.name, s.owner_id, u.name as owner_name, u.email as owner_email
             FROM shops s JOIN users u ON u.id = s.owner_id
             WHERE s.id = $1`,
            [shopId]
          );
          const shop = shopRes.rows[0] as
            | { id: string; name: string; owner_id: string; owner_name?: string; owner_email?: string }
            | undefined;
          if (!shop) continue;

          const shopSubtotal = shopItems.reduce((sum, i) => sum + Number(i.price) * i.quantity, 0);

          await createNotification({
            userId: shop.owner_id,
            type: 'new_order',
            payload: {
              title: `New order ${shortId}`,
              message: `${buyer?.name || 'A shopper'} ordered ${shopItems.length} item(s) worth ₹${shopSubtotal.toLocaleString('en-IN')}.`,
              orderId: order.id,
              shopId: shop.id,
              total: shopSubtotal,
              href: '/seller/orders',
            },
          });

          sendOrderPlacedSellerEmail({
            to: shop.owner_email,
            sellerName: shop.owner_name,
            shopName: shop.name,
            buyerName: buyer?.name,
            buyerPhone: buyer?.phone,
            orderId: order.id,
            items: shopItems,
            shopSubtotal,
            paymentMethod: data.payment_method || 'cod',
            address: addrText || undefined,
          });
        }

        await notifyAdmins({
          type: 'new_order',
          payload: {
            title: `Order ${shortId} placed`,
            message: `${buyer?.name || 'Shopper'} placed an order for ₹${total.toLocaleString('en-IN')}.`,
            orderId: order.id,
            total,
            href: '/admin/orders',
          },
        });
      })(),
      'placeOrder.notify'
    );

    return fullOrder;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getMyOrders(userId: string, query: Request['query']) {
  const { page, limit, offset } = parsePagination(query);
  const { status } = query;

  const conditions = ['o.shopper_id = $1'];
  const values: unknown[] = [userId];
  let idx = 2;

  if (status && status !== 'all') {
    conditions.push(`o.status = $${idx++}`);
    values.push(status);
  }

  const where = conditions.join(' AND ');

  const [data, count] = await Promise.all([
    db.query(
      `SELECT o.*,
         COUNT(oi.id)::int as item_count,
         COALESCE(
           json_agg(
             json_build_object(
               'id', oi.id,
               'order_id', oi.order_id,
               'product_id', oi.product_id,
               'shop_id', oi.shop_id,
               'shop_name', s.name,
               'shop_photo_url', s.photo_url,
               'shop_phone', s.phone,
               'shop_address', s.address,
               'shop_city', s.city,
               'shop_pincode', s.pincode,
               'shop_gstin', s.gstin,
               'name', oi.name,
               'price', oi.price,
               'quantity', oi.quantity,
               'image_url', oi.image_url
             )
           ) FILTER (WHERE oi.id IS NOT NULL),
           '[]'::json
         ) as items
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       LEFT JOIN shops s ON s.id = oi.shop_id
       WHERE ${where}
       GROUP BY o.id
       ORDER BY o.created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    ),
    db.query(`SELECT COUNT(*) FROM orders o WHERE ${where}`, values),
  ]);

  return {
    orders: data.rows,
    meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit),
  };
}

export async function getOrder(orderId: string, userId: string, role?: string) {
  const result = await db.query(
    `SELECT o.*,
       COALESCE(
         json_agg(
           json_build_object(
             'id', oi.id,
             'order_id', oi.order_id,
             'product_id', oi.product_id,
             'shop_id', oi.shop_id,
             'shop_name', s.name,
             'shop_photo_url', s.photo_url,
             'shop_phone', s.phone,
             'shop_address', s.address,
             'shop_city', s.city,
             'shop_pincode', s.pincode,
             'shop_gstin', s.gstin,
             'name', oi.name,
             'price', oi.price,
             'quantity', oi.quantity,
             'image_url', oi.image_url
           )
         ) FILTER (WHERE oi.id IS NOT NULL),
         '[]'::json
       ) as items
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     LEFT JOIN shops s ON s.id = oi.shop_id
     WHERE o.id = $1
       AND (
         $3 = 'admin'
         OR o.shopper_id = $2
         OR EXISTS (
           SELECT 1 FROM order_items oi2
           JOIN shops s2 ON s2.id = oi2.shop_id
           WHERE oi2.order_id = o.id AND s2.owner_id = $2
         )
       )
     GROUP BY o.id`,
    [orderId, userId, role ?? 'shopper']
  );
  if (!result.rowCount) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  return result.rows[0];
}

export async function cancelOrder(orderId: string, userId: string) {
  const result = await db.query(
    `UPDATE orders SET status = 'cancelled'
     WHERE id = $1 AND shopper_id = $2 AND status IN ('placed','confirmed')
     RETURNING *`,
    [orderId, userId]
  );
  if (!result.rowCount) throw new AppError(400, 'CANNOT_CANCEL', 'Order cannot be cancelled at this stage');

  fireAndForget(
    (async () => {
      const shortId = `#${orderId.slice(0, 8).toUpperCase()}`;
      const buyerRes = await db.query('SELECT name FROM users WHERE id = $1', [userId]);
      const buyerName = (buyerRes.rows[0]?.name as string | undefined) ?? 'Customer';
      const shopsRes = await db.query(
        `SELECT DISTINCT s.id, s.name, s.owner_id, u.name as owner_name, u.email as owner_email
         FROM order_items oi
         JOIN shops s ON s.id = oi.shop_id
         JOIN users u ON u.id = s.owner_id
         WHERE oi.order_id = $1`,
        [orderId]
      );
      for (const shop of shopsRes.rows as { id: string; name: string; owner_id: string; owner_name?: string; owner_email?: string }[]) {
        await createNotification({
          userId: shop.owner_id,
          type: 'order_cancelled',
          payload: {
            title: `Order ${shortId} cancelled`,
            message: `${buyerName} cancelled order ${shortId} at ${shop.name}.`,
            orderId,
            href: '/seller/orders',
          },
        });
        sendOrderCancelledSellerEmail({
          to: shop.owner_email,
          sellerName: shop.owner_name,
          shopName: shop.name,
          buyerName,
          orderId,
        });
      }
    })(),
    'cancelOrder.notify'
  );

  return result.rows[0];
}

export async function trackOrder(orderId: string, userId: string) {
  const order = (await getOrder(orderId, userId)) as {
    id: string;
    status: string;
    created_at: string;
  };

  const statusFlow = ['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered'];
  const currentIdx = statusFlow.indexOf(order.status);

  const timeline = statusFlow.map((s, i) => ({
    status: s,
    label: s.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
    completed: currentIdx >= 0 && i <= currentIdx,
    current: i === currentIdx,
  }));

  return { order, timeline };
}
