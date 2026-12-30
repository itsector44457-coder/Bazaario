import { Request, Response, NextFunction, RequestHandler } from 'express';
import { kvIncr } from '../config/redis';

interface RateLimitOptions {
  windowSecs: number;
  max: number;
  keyPrefix?: string;
}

export function rateLimiter(opts: RateLimitOptions): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';
    const prefix = opts.keyPrefix ?? 'ratelimit';
    const key = `${prefix}:${ip}:${req.path}`;

    try {
      const current = await kvIncr(key, opts.windowSecs);

      res.setHeader('X-RateLimit-Limit', opts.max);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, opts.max - current));

      if (current > opts.max) {
        res.setHeader('Retry-After', String(opts.windowSecs));
        res.status(429).json({
          success: false,
          error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests, please slow down.' },
        });
        return;
      }
    } catch {
      // Fail open on rate limiter errors
    }
    next();
  };
}

// Prebuilt limiters (generous in dev to support rich frontend data fetching)
export const apiLimiter = rateLimiter({ windowSecs: 60, max: 300, keyPrefix: 'ratelimit:api' });
export const authLimiter = rateLimiter({ windowSecs: 60, max: 30, keyPrefix: 'ratelimit:auth' });
