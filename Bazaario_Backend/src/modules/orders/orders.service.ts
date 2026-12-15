import { db } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { parsePagination, buildMeta } from '../../utils/pagination';
import { notifyUser } from '../../socket/index';
import type { Request } from 'express';

export async function placeOrder(
  userId: string,
  data: {
    payment_method: string;
    address_snapshot: Record<string, unknown>;
    coupon_code?: string;
    items?: { product_id: string; quantity: number }[];
  }
) {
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
      for (const reqItem of data.items) {
        const prodRes = await client.query(
          `SELECT id as product_id, price, name, images[1] as image, shop_id, stock_count
           FROM products
           WHERE id = $1 AND is_active = true AND in_stock = true`,
          [reqItem.product_id]
        );
        if (prodRes.rowCount) {
          const row = prodRes.rows[0] as Omit<(typeof items)[number], 'quantity'>;
          items.push({ ...row, quantity: Math.max(1, Number(reqItem.quantity) || 1) });
        }
      }
    } else {
      const cartResult = await client.query(
        `SELECT ci.product_id, ci.quantity, p.price, p.name, p.images[1] as image, p.shop_id, p.stock_count
         FROM cart_items ci
         JOIN products p ON p.id = ci.product_id
         WHERE ci.user_id = $1 AND p.is_active = true AND p.in_stock = true`,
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

    const fullOrder = await getOrder(order.id, userId);
    notifyUser(userId, 'order_placed', { orderId: order.id, total });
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

export async function getOrder(orderId: string, userId: string) {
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
             'shop_phone', s.phone,
             'shop_address', s.address,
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
     WHERE o.id = $1 AND o.shopper_id = $2
     GROUP BY o.id`,
    [orderId, userId]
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
