import { db } from '../../config/db';
import { parsePagination, buildMeta } from '../../utils/pagination';
import { getIo, notifyUser } from '../../socket/index';
import type { Request } from 'express';

export async function getConversations(userId: string) {
  // Works for both shoppers (grouped by shop) and sellers (grouped by customer + shop)
  const result = await db.query(
    `SELECT DISTINCT ON (m.shop_id, CASE WHEN s.owner_id = $1 THEN (CASE WHEN m.sender_id = $1 THEN m.receiver_id ELSE m.sender_id END) ELSE s.owner_id END)
       m.shop_id,
       s.name as shop_name,
       s.photo_url as shop_photo,
       s.owner_id as shop_owner_id,
       CASE WHEN s.owner_id = $1 THEN other_u.id ELSE s.owner_id END as other_user_id,
       CASE WHEN s.owner_id = $1 THEN other_u.name ELSE s.name END as other_name,
       CASE WHEN s.owner_id = $1 THEN other_u.avatar_url ELSE s.photo_url END as other_avatar,
       m.content as last_message,
       m.created_at,
       m.is_read,
       (SELECT COUNT(*)::int FROM messages m2
        WHERE m2.shop_id = m.shop_id
          AND m2.receiver_id = $1
          AND m2.is_read = false) as unread_count
     FROM messages m
     JOIN shops s ON s.id = m.shop_id
     LEFT JOIN users other_u ON other_u.id = (CASE WHEN m.sender_id = $1 THEN m.receiver_id ELSE m.sender_id END)
     WHERE m.sender_id = $1 OR m.receiver_id = $1
     ORDER BY m.shop_id,
       CASE WHEN s.owner_id = $1 THEN (CASE WHEN m.sender_id = $1 THEN m.receiver_id ELSE m.sender_id END) ELSE s.owner_id END,
       m.created_at DESC`,
    [userId]
  );
  return result.rows;
}

export async function getMessages(userId: string, shopId: string, query: Request['query']) {
  const { page, limit, offset } = parsePagination(query);
  const customerId = query.customer_id ? String(query.customer_id) : null;

  const extraFilter = customerId ? `AND (m.sender_id = $5 OR m.receiver_id = $5)` : '';
  const dataParams = customerId ? [shopId, userId, limit, offset, customerId] : [shopId, userId, limit, offset];
  const countParams = customerId ? [shopId, userId, customerId] : [shopId, userId];

  const [data, count] = await Promise.all([
    db.query(
      `SELECT m.*, u.name as sender_name, u.avatar_url as sender_avatar
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.shop_id = $1 AND (m.sender_id = $2 OR m.receiver_id = $2)
         ${customerId ? `AND (m.sender_id = $5 OR m.receiver_id = $5)` : ''}
       ORDER BY m.created_at DESC LIMIT $3 OFFSET $4`,
      dataParams
    ),
    db.query(
      `SELECT COUNT(*) FROM messages m
       WHERE m.shop_id = $1 AND (m.sender_id = $2 OR m.receiver_id = $2)
         ${customerId ? `AND (m.sender_id = $3 OR m.receiver_id = $3)` : ''}`,
      countParams
    ),
  ]);
  void extraFilter;
  return {
    messages: data.rows.reverse(),
    meta: buildMeta(parseInt(count.rows[0].count as string, 10), page, limit),
  };
}

export async function sendMessage(
  senderId: string,
  shopId: string,
  content: string,
  explicitReceiverId?: string
) {
  const shopResult = await db.query('SELECT owner_id FROM shops WHERE id = $1', [shopId]);
  const ownerId = shopResult.rows[0]?.owner_id as string | undefined;

  let receiverId = explicitReceiverId;
  if (!receiverId) {
    if (ownerId && ownerId !== senderId) {
      receiverId = ownerId;
    } else {
      const lastOther = await db.query(
        `SELECT CASE WHEN sender_id = $1 THEN receiver_id ELSE sender_id END as other_id
         FROM messages WHERE shop_id = $2 AND (sender_id = $1 OR receiver_id = $1)
         ORDER BY created_at DESC LIMIT 1`,
        [senderId, shopId]
      );
      receiverId = (lastOther.rows[0]?.other_id as string | undefined) ?? ownerId ?? senderId;
    }
  }

  const result = await db.query(
    `INSERT INTO messages (sender_id, receiver_id, shop_id, content)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [senderId, receiverId, shopId, content.trim()]
  );

  const userRes = await db.query('SELECT name, avatar_url FROM users WHERE id = $1', [senderId]);
  const msg = {
    ...(result.rows[0] as Record<string, unknown>),
    sender_name: userRes.rows[0]?.name,
    sender_avatar: userRes.rows[0]?.avatar_url,
  };

  try {
    const io = getIo();
    io?.of('/chat').to(`shop:${shopId}`).to(`user:${receiverId}`).to(`user:${senderId}`).emit('new_message', msg);
    notifyUser(receiverId, 'new_message_alert', { shopId, preview: content.trim().slice(0, 60) });
  } catch {
    // ignore socket emission errors
  }

  return msg;
}

export async function markRead(userId: string, shopId: string) {
  await db.query(
    'UPDATE messages SET is_read = true WHERE shop_id = $1 AND receiver_id = $2 AND is_read = false',
    [shopId, userId]
  );
}
