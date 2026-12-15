import { Request, Response, NextFunction, RequestHandler } from 'express';
import { verifyAccessToken, JwtPayload } from '../utils/jwt';
import { AppError } from './errorHandler';

// Extend Express Request
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export function verifyToken(...roles: string[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authorization header missing'));
    }

    const token = authHeader.split(' ')[1];
    try {
      const payload = verifyAccessToken(token);

      if (roles.length > 0 && !roles.includes(payload.role)) {
        return next(new AppError(403, 'FORBIDDEN', 'Insufficient permissions'));
      }

      req.user = payload;
      next();
    } catch {
      next(new AppError(401, 'UNAUTHORIZED', 'Invalid or expired token'));
    }
  };
}
