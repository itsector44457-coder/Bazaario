import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { redis, isRedisReady } from '../config/redis';
import { socketAuth } from './socketAuth';
import { logger } from '../config/logger';
import { db } from '../config/db';

let io: Server;

export function getIo(): Server {
  return io;
}

export function notifyUser(userId: string, event: string, data: unknown): void {
  io?.of('/notifications').to(`user:${userId}`).emit(event, data);
}

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN?.split(',').map((o) => o.trim()) ?? ['http://localhost:3000'],
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
  });

  // Attach Redis adapter only when Redis is live so local/fallback mode stays crash-free
  if (isRedisReady()) {
    try {
      const pubClient = redis.duplicate();
      const subClient = redis.duplicate();
      pubClient.on('error', (err) => logger.warn('Socket pubClient error', { error: err.message }));
      subClient.on('error', (err) => logger.warn('Socket subClient error', { error: err.message }));
      io.adapter(createAdapter(pubClient, subClient));
      logger.info('Socket.io Redis adapter initialized');
    } catch (err) {
      logger.warn('Socket.io Redis adapter failed, using in-memory', {
        error: (err as Error).message,
      });
    }
  } else {
    logger.info('Socket.io initialized with in-memory adapter');
  }

  // ── /chat namespace ──────────────────────────────────────────────────────────
  const chat = io.of('/chat');
  chat.use(socketAuth);

  chat.on('connection', (socket: Socket) => {
    const userId = socket.data.userId as string;
    logger.debug(`Chat connected: ${userId}`);

    void socket.join(`user:${userId}`);

    socket.on('join_conversation', (data: { shopId: string; customerId?: string }) => {
      if (!data?.shopId) return;
      void socket.join(`shop:${data.shopId}`);
      if (data.customerId) {
        void socket.join(`conv:${data.shopId}:${data.customerId}`);
      } else {
        void socket.join(`conv:${data.shopId}:${userId}`);
      }
    });

    socket.on(
      'send_message',
      async (data: { shopId: string; content: string; receiverId?: string }) => {
        try {
          if (!data?.shopId || !data?.content?.trim()) return;

          const shopResult = await db.query(
            'SELECT owner_id FROM shops WHERE id = $1',
            [data.shopId]
          );
          const ownerId = shopResult.rows[0]?.owner_id as string | undefined;
          let receiverId = data.receiverId;

          if (!receiverId) {
            if (ownerId && ownerId !== userId) {
              receiverId = ownerId;
            } else {
              // Shop owner replying without explicit receiverId: reply to latest customer in this shop
              const lastCustomer = await db.query(
                `SELECT CASE WHEN sender_id = $1 THEN receiver_id ELSE sender_id END AS other_id
                 FROM messages
                 WHERE shop_id = $2 AND (sender_id = $1 OR receiver_id = $1)
                 ORDER BY created_at DESC LIMIT 1`,
                [userId, data.shopId]
              );
              receiverId = (lastCustomer.rows[0]?.other_id as string | undefined) ?? ownerId ?? userId;
            }
          }

          const result = await db.query(
            `INSERT INTO messages (sender_id, receiver_id, shop_id, content)
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [userId, receiverId, data.shopId, data.content.trim()]
          );

          const senderRow = await db.query('SELECT name, avatar_url FROM users WHERE id = $1', [userId]);
          const message = {
            ...(result.rows[0] as Record<string, unknown>),
            sender_name: senderRow.rows[0]?.name,
            sender_avatar: senderRow.rows[0]?.avatar_url,
          };

          chat.to(`shop:${data.shopId}`).to(`user:${receiverId}`).to(`user:${userId}`).emit('new_message', message);

          notifyUser(receiverId, 'new_message_alert', {
            shopId: data.shopId,
            preview: data.content.trim().slice(0, 60),
          });
        } catch (err) {
          logger.error('send_message error', { error: (err as Error).message });
        }
      }
    );

    socket.on('typing', (data: { shopId: string }) => {
      if (!data?.shopId) return;
      socket.to(`shop:${data.shopId}`).emit('typing_indicator', { userId, shopId: data.shopId });
    });

    socket.on('mark_read', async (data: { shopId: string; senderId?: string }) => {
      try {
        if (!data?.shopId) return;
        await db.query(
          'UPDATE messages SET is_read = true WHERE shop_id = $1 AND receiver_id = $2 AND is_read = false',
          [data.shopId, userId]
        );
        socket.to(`shop:${data.shopId}`).emit('messages_read', { shopId: data.shopId });
      } catch (err) {
        logger.error('mark_read error', { error: (err as Error).message });
      }
    });

    socket.on('disconnect', () => {
      logger.debug(`Chat disconnected: ${userId}`);
    });
  });

  // ── /notifications namespace ─────────────────────────────────────────────────
  const notifications = io.of('/notifications');
  notifications.use(socketAuth);

  notifications.on('connection', (socket: Socket) => {
    const userId = socket.data.userId as string;
    void socket.join(`user:${userId}`);
    logger.debug(`Notifications connected: ${userId}`);

    socket.on('disconnect', () => {
      logger.debug(`Notifications disconnected: ${userId}`);
    });
  });

  logger.info('✅ Socket.io initialized with /chat and /notifications namespaces');
  return io;
}
