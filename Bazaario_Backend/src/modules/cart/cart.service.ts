import { db } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';

export async function getCart(userId: string) {
  const result = await db.query(
    `SELECT ci.id, ci.quantity, ci.product_id,
       p.name, p.price, p.original_price, p.images[1] as image,
       p.in_stock, p.stock_count, p.delivery_eta,
       s.name as shop_name, s.id as shop_id, s.distance_label as store_distance
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     JOIN shops s ON s.id = p.shop_id
     WHERE ci.user_id = $1 AND p.is_active = true
     ORDER BY ci.created_at DESC`,
    [userId]
  );
  return result.rows;
}

export async function addItem(userId: string, productId: string, quantity: number) {
  const product = await db.query('SELECT id, stock_count, in_stock FROM products WHERE id = $1 AND is_active = true', [productId]);
  if (!product.rowCount) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');
  if (!product.rows[0].in_stock) throw new AppError(400, 'OUT_OF_STOCK', 'Product is out of stock');

  const result = await db.query(
    `INSERT INTO cart_items (user_id, product_id, quantity)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, product_id) DO UPDATE
       SET quantity = LEAST(cart_items.quantity + EXCLUDED.quantity, 99)
     RETURNING *`,
    [userId, productId, Math.max(1, quantity)]
  );
  return result.rows[0];
}

export async function updateItem(userId: string, productId: string, quantity: number) {
  if (quantity <= 0) return removeItem(userId, productId);
  const result = await db.query(
    'UPDATE cart_items SET quantity = $1 WHERE user_id = $2 AND product_id = $3 RETURNING *',
    [quantity, userId, productId]
  );
  if (!result.rowCount) throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'Item not in cart');
  return result.rows[0];
}

export async function removeItem(userId: string, productId: string) {
  await db.query('DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2', [userId, productId]);
}

export async function clearCart(userId: string) {
  await db.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);
}

export async function validateCoupon(code: string, subtotal: number) {
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) throw new AppError(400, 'INVALID_COUPON', 'Coupon code is required');

  const res = await db.query(
    `SELECT * FROM coupons
     WHERE UPPER(code) = $1 AND is_active = true
       AND (expires_at IS NULL OR expires_at > NOW())`,
    [cleanCode]
  );
  if (!res.rowCount) throw new AppError(404, 'INVALID_COUPON', 'Invalid or expired coupon code');

  const coupon = res.rows[0] as {
    code: string;
    title: string;
    discount_type: string;
    discount_value: number;
    min_order: number;
    max_discount: number | null;
  };

  if (subtotal < coupon.min_order) {
    throw new AppError(
      400,
      'MIN_ORDER_NOT_MET',
      `Minimum order of ₹${coupon.min_order} required for ${coupon.code}`
    );
  }

  let discount =
    coupon.discount_type === 'percent'
      ? Math.round((subtotal * coupon.discount_value) / 100)
      : Number(coupon.discount_value);

  if (coupon.max_discount !== null && coupon.max_discount > 0) {
    discount = Math.min(discount, Number(coupon.max_discount));
  }
  discount = Math.min(discount, subtotal);

  return {
    valid: true,
    code: coupon.code,
    title: coupon.title,
    discount_amount: discount,
  };
}
