import { Socket } from 'socket.io';
import { verifyAccessToken } from '../utils/jwt';
import { logger } from '../config/logger';

export function socketAuth(socket: Socket, next: (err?: Error) => void): void {
  const token =
    (socket.handshake.auth as Record<string, unknown>).token as string | undefined ||
    socket.handshake.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return next(new Error('Authentication required'));
  }

  try {
    const payload = verifyAccessToken(token);
    socket.data.userId = payload.id;
    socket.data.role = payload.role;
    next();
  } catch (err) {
    logger.warn('Socket auth failed', { error: (err as Error).message });
    next(new Error('Invalid or expired token'));
  }
}
