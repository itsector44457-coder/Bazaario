import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export interface JwtPayload {
  id: string;
  role: 'shopper' | 'seller' | 'admin';
  /**
   * Token purpose. Access tokens are short-lived (15m default) and travel in
   * the Authorization header / frontend storage; refresh tokens are long-lived
   * (30d) and live in the httpOnly cookie + server-side session store.
   * Enforcing the type stops a stolen refresh token from being replayed as a
   * bearer access token (and vice versa).
   *
   * Legacy tokens issued before type claims existed have no `type`; they are
   * accepted by both verifiers during a one-time sunset (≤30 days, until the
   * last legacy token expires or is rotated). The refresh endpoint additionally
   * requires a live server-side session for every token.
   */
  type?: 'access' | 'refresh';
  iat?: number;
}

export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign({ ...payload, type: 'access' }, env.JWT_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES as string,
    algorithm: 'HS256',
  } as jwt.SignOptions);
}

export function signRefreshToken(payload: JwtPayload): string {
  return jwt.sign({ ...payload, type: 'refresh' }, env.JWT_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES as string,
    algorithm: 'HS256',
  } as jwt.SignOptions);
}

export function verifyAccessToken(token: string): JwtPayload {
  const payload = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ['HS256'],
  }) as JwtPayload;
  if (payload.type === 'refresh') {
    throw new jwt.JsonWebTokenError('Refresh token cannot be used as an access token');
  }
  return payload;
}

export function verifyRefreshToken(token: string): JwtPayload {
  const payload = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ['HS256'],
  }) as JwtPayload;
  if (payload.type === 'access') {
    throw new jwt.JsonWebTokenError('Access token cannot be used as a refresh token');
  }
  return payload;
}
