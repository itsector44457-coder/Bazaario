import { db } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { parsePagination, buildMeta } from '../../utils/pagination';
import type { Request } from 'express';

export async function listRentals(query: Request['query']) {
  const { page, limit, offset } = parsePagination(query);
  const [data, count] = await Promise.all([
    db.query(
      `SELECT ri.*, s.name as shop_name, s.city as shop_city, s.distance_label as store_distance
       FROM rental_items ri
       JOIN shops s ON s.id = ri.shop_id
       WHERE ri.is_active = true
       ORDER BY ri.created_at DESC LIMIT $1 OFFSET $2`,
      [limit, offset]
    ),
    db.query('SELECT COUNT(*) FROM rental_items WHERE is_active = true'),
  ]);
  return { rentals: data.rows, meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit) };
}

export async function getRental(id: string) {
  const result = await db.query(
    `SELECT ri.*, s.name as shop_name, s.phone as shop_phone, s.address as shop_address, s.city as shop_city
     FROM rental_items ri JOIN shops s ON s.id = ri.shop_id
     WHERE ri.id = $1 AND ri.is_active = true`,
    [id]
  );
  if (!result.rowCount) throw new AppError(404, 'RENTAL_NOT_FOUND', 'Rental item not found');
  return result.rows[0];
}

export async function createRental(sellerId: string, data: Record<string, unknown>) {
  const shopResult = await db.query('SELECT id FROM shops WHERE owner_id = $1 AND status = $2', [sellerId, 'approved']);
  if (!shopResult.rowCount) throw new AppError(403, 'SHOP_NOT_APPROVED', 'Shop must be approved');

  const result = await db.query(
    `INSERT INTO rental_items (shop_id, name, description, price_per_day, deposit, images, available_from, available_to)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [
      shopResult.rows[0].id,
      data.name,
      data.description ?? null,
      data.price_per_day,
      data.deposit ?? 0,
      data.images ?? [],
      data.available_from ?? null,
      data.available_to ?? null,
    ]
  );
  return result.rows[0];
}

export async function getRentalCart(userId: string) {
  const res = await db.query(
    `SELECT rc.*, ri.name, ri.price_per_day, ri.deposit, ri.images, s.name as shop_name
     FROM rental_cart rc
     JOIN rental_items ri ON ri.id = rc.rental_item_id
     JOIN shops s ON s.id = ri.shop_id
     WHERE rc.user_id = $1
     ORDER BY rc.created_at DESC`,
    [userId]
  );
  return res.rows;
}

export async function addToRentalCart(userId: string, data: { rental_item_id: string; days: number; quantity: number }) {
  const result = await db.query(
    `INSERT INTO rental_cart (user_id, rental_item_id, days, quantity)
     VALUES ($1,$2,$3,$4)
     ON CONFLICT (user_id, rental_item_id) DO UPDATE SET days = EXCLUDED.days, quantity = EXCLUDED.quantity
     RETURNING *`,
    [userId, data.rental_item_id, Math.max(1, data.days || 1), Math.max(1, data.quantity || 1)]
  );
  return result.rows[0];
}

export async function removeRentalCartItem(userId: string, id: string) {
  await db.query('DELETE FROM rental_cart WHERE user_id = $1 AND (id = $2 OR rental_item_id = $2)', [userId, id]);
}

export async function getRentalOrders(userId: string) {
  const res = await db.query(
    `SELECT ro.*, ri.name, ri.images, s.name as shop_name
     FROM rental_orders ro
     JOIN rental_items ri ON ri.id = ro.rental_item_id
     JOIN shops s ON s.id = ri.shop_id
     WHERE ro.user_id = $1
     ORDER BY ro.created_at DESC`,
    [userId]
  );
  return res.rows;
}

export async function placeRentalOrder(userId: string, data: { rental_item_id?: string; days?: number }) {
  // If rental_item_id provided, book that item directly; otherwise convert rental_cart
  if (data.rental_item_id) {
    const itemResult = await db.query('SELECT * FROM rental_items WHERE id = $1 AND is_active = true', [data.rental_item_id]);
    if (!itemResult.rowCount) throw new AppError(404, 'RENTAL_NOT_FOUND', 'Rental item not found');
    const item = itemResult.rows[0] as { price_per_day: number; deposit: number };
    const days = Math.max(1, data.days || 1);
    const total = Number(item.price_per_day) * days;
    const result = await db.query(
      `INSERT INTO rental_orders (user_id, rental_item_id, days, total, deposit, status)
       VALUES ($1,$2,$3,$4,$5,'confirmed') RETURNING *`,
      [userId, data.rental_item_id, days, total, item.deposit]
    );
    return result.rows[0];
  }

  const cartRes = await db.query(
    `SELECT rc.*, ri.price_per_day, ri.deposit
     FROM rental_cart rc JOIN rental_items ri ON ri.id = rc.rental_item_id
     WHERE rc.user_id = $1`,
    [userId]
  );
  if (!cartRes.rowCount) throw new AppError(400, 'EMPTY_RENTAL_CART', 'Rental cart is empty');

  const orders = [];
  for (const row of cartRes.rows as { rental_item_id: string; days: number; quantity: number; price_per_day: number; deposit: number }[]) {
    const total = Number(row.price_per_day) * row.days * row.quantity;
    const inserted = await db.query(
      `INSERT INTO rental_orders (user_id, rental_item_id, days, total, deposit, status)
       VALUES ($1,$2,$3,$4,$5,'confirmed') RETURNING *`,
      [userId, row.rental_item_id, row.days, total, Number(row.deposit) * row.quantity]
    );
    orders.push(inserted.rows[0]);
  }
  await db.query('DELETE FROM rental_cart WHERE user_id = $1', [userId]);
  return orders[0];
}
