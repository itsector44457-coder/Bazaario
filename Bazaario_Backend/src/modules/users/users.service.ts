import { db } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';

export async function getProfile(userId: string) {
  const result = await db.query(
    'SELECT id, name, email, phone, role, avatar_url, email_verified, email_verified_at, created_at FROM users WHERE id = $1',
    [userId]
  );
  if (!result.rowCount) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  return result.rows[0];
}

export async function updateProfile(userId: string, data: { name?: string; avatar_url?: string }) {
  const fields: string[] = [];
  const values: unknown[] = [];
  let i = 1;
  if (data.name) { fields.push(`name = $${i++}`); values.push(data.name); }
  if (data.avatar_url) {
    if (!/^https:\/\//.test(data.avatar_url) || data.avatar_url.length > 2048) {
      throw new AppError(400, 'INVALID_AVATAR_URL', 'Avatar URL must be a valid https URL');
    }
    fields.push(`avatar_url = $${i++}`); values.push(data.avatar_url);
  }
  if (!fields.length) throw new AppError(400, 'NO_FIELDS', 'Nothing to update');
  values.push(userId);
  const result = await db.query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${i} RETURNING id, name, email, phone, avatar_url`,
    values
  );
  return result.rows[0];
}

export async function getAddresses(userId: string) {
  const result = await db.query(
    'SELECT * FROM user_addresses WHERE user_id = $1 ORDER BY is_default DESC',
    [userId]
  );
  return result.rows;
}

export async function addAddress(userId: string, data: {
  label: string; address_line: string; city: string;
  pincode: string; lat?: number; lng?: number; is_default?: boolean;
}) {
  if (data.is_default) {
    await db.query('UPDATE user_addresses SET is_default = false WHERE user_id = $1', [userId]);
  }
  const result = await db.query(
    `INSERT INTO user_addresses (user_id, label, address_line, city, pincode, lat, lng, is_default)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [userId, data.label, data.address_line, data.city, data.pincode,
     data.lat ?? null, data.lng ?? null, data.is_default ?? false]
  );
  return result.rows[0];
}

export async function deleteAddress(userId: string, addressId: string) {
  const result = await db.query(
    'DELETE FROM user_addresses WHERE id = $1 AND user_id = $2 RETURNING id',
    [addressId, userId]
  );
  if (!result.rowCount) throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Address not found');
}
