import { db } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';

export async function getWishlist(userId: string) {
  const result = await db.query(
    `SELECT w.id as wishlist_id, w.created_at as wishlisted_at,
       p.*, s.name as shop_name, s.distance_label as store_distance,
       c.name as category_name, c.slug as category_slug
     FROM wishlists w
     JOIN products p ON p.id = w.product_id
     LEFT JOIN shops s ON s.id = p.shop_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE w.user_id = $1 AND p.is_active = true
     ORDER BY w.created_at DESC`,
    [userId]
  );
  return result.rows;
}

export async function toggleWishlist(userId: string, productId: string) {
  const prod = await db.query('SELECT id FROM products WHERE id = $1 AND is_active = true', [productId]);
  if (!prod.rowCount) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found');

  const existing = await db.query(
    'SELECT id FROM wishlists WHERE user_id = $1 AND product_id = $2',
    [userId, productId]
  );
  if (existing.rowCount && existing.rowCount > 0) {
    await db.query('DELETE FROM wishlists WHERE user_id = $1 AND product_id = $2', [userId, productId]);
    return { wishlisted: false, product_id: productId };
  }

  await db.query('INSERT INTO wishlists (user_id, product_id) VALUES ($1, $2)', [userId, productId]);
  return { wishlisted: true, product_id: productId };
}

export async function removeWishlist(userId: string, productId: string) {
  await db.query('DELETE FROM wishlists WHERE user_id = $1 AND product_id = $2', [userId, productId]);
}
