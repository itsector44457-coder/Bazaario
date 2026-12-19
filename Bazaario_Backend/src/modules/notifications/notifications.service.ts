import { db } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { parsePagination, buildMeta } from '../../utils/pagination';
import { notifyUser } from '../../socket/index';
import { logger } from '../../config/logger';
import type { Request } from 'express';

export async function createNotification(params: {
  userId: string;
  type: string;
  payload: Record<string, unknown>;
}): Promise<void> {
  try {
    const result = await db.query(
      `INSERT INTO notifications (user_id, type, payload)
       VALUES ($1, $2, $3::jsonb)
       RETURNING *`,
      [params.userId, params.type, JSON.stringify(params.payload)]
    );
    const notification = result.rows[0];
    notifyUser(params.userId, 'new_notification', notification);
    notifyUser(params.userId, params.type, params.payload);
  } catch (err) {
    logger.warn('Failed to persist notification', {
      userId: params.userId,
      type: params.type,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

export async function notifyAdmins(params: {
  type: string;
  payload: Record<string, unknown>;
}): Promise<{ id: string; email: string | null; name: string | null }[]> {
  try {
    const admins = await db.query(
      `SELECT id, email, name FROM users WHERE role = 'admin' AND is_active = true`
    );
    const rows = admins.rows as { id: string; email: string | null; name: string | null }[];
    await Promise.allSettled(
      rows.map((admin) =>
        createNotification({
          userId: admin.id,
          type: params.type,
          payload: params.payload,
        })
      )
    );
    return rows;
  } catch (err) {
    logger.warn('Failed to notify admins', {
      error: err instanceof Error ? err.message : String(err),
    });
    return [];
  }
}

export async function listNotifications(userId: string, query: Request['query']) {
  const { page, limit, offset } = parsePagination(query, 15);
  const unreadOnly = query.unread === 'true' || query.unread === '1';

  const conditions: string[] = ['user_id = $1'];
  const values: unknown[] = [userId];
  if (unreadOnly) conditions.push('is_read = false');
  const where = conditions.join(' AND ');

  const [data, count] = await Promise.all([
    db.query(
      `SELECT * FROM notifications
       WHERE ${where}
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [...values, limit, offset]
    ),
    db.query(`SELECT COUNT(*) FROM notifications WHERE ${where}`, values),
  ]);

  return {
    notifications: data.rows,
    meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit),
  };
}

export async function getUnreadCount(userId: string) {
  const result = await db.query(
    'SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND is_read = false',
    [userId]
  );
  return { count: parseInt(result.rows[0].count as string, 10) };
}

export async function markRead(notificationId: string, userId: string) {
  const result = await db.query(
    'UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2 RETURNING *',
    [notificationId, userId]
  );
  if (!result.rowCount) throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found');
  return result.rows[0];
}

export async function markAllRead(userId: string) {
  const result = await db.query(
    'UPDATE notifications SET is_read = true WHERE user_id = $1 AND is_read = false RETURNING id',
    [userId]
  );
  return { updated_count: result.rowCount ?? 0 };
}
