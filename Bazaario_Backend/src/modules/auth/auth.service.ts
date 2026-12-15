import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { db } from '../../config/db';
import { kvGet, kvSet, kvDel } from '../../config/redis';
import { signAccessToken, signRefreshToken, verifyAccessToken, JwtPayload } from '../../utils/jwt';
import { sendOtp, verifyOtp } from '../../utils/otp';
import { AppError } from '../../middleware/errorHandler';
import { env, isConfiguredSecret } from '../../config/env';
import { logger } from '../../config/logger';
import type { RegisterInput, LoginInput } from './auth.schema';

const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);
const REFRESH_TTL = 30 * 24 * 60 * 60; // 30 days in seconds

async function generateTokenPair(payload: JwtPayload): Promise<{ accessToken: string; refreshToken: string }> {
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  await kvSet(`session:${refreshToken}`, JSON.stringify(payload), REFRESH_TTL);
  return { accessToken, refreshToken };
}

export async function register(input: RegisterInput) {
  const { name, email, phone, password, role } = input;

  if (email) {
    const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rowCount && existing.rowCount > 0) {
      throw new AppError(409, 'EMAIL_TAKEN', 'Email already in use');
    }
  }
  if (phone) {
    const existing = await db.query('SELECT id FROM users WHERE phone = $1', [phone]);
    if (existing.rowCount && existing.rowCount > 0) {
      throw new AppError(409, 'PHONE_TAKEN', 'Phone number already registered');
    }
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const result = await db.query(
    `INSERT INTO users (name, email, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, email, phone, role, avatar_url, created_at`,
    [name, email ?? null, phone ?? null, passwordHash, role]
  );

  const user = result.rows[0] as { id: string; role: 'shopper' | 'seller' | 'admin' };
  const tokens = await generateTokenPair({ id: user.id, role: user.role });

  return { user: result.rows[0], ...tokens };
}

export async function login(input: LoginInput) {
  const identifier = input.identifier.trim().replace(/\s+/g, '');
  const { password } = input;

  const result = await db.query(
    `SELECT id, name, email, phone, role, avatar_url, password_hash, is_active, created_at
     FROM users
     WHERE (email = $1 OR phone = $1)`,
    [identifier]
  );

  if (!result.rowCount || result.rowCount === 0) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email/phone or password');
  }

  const user = result.rows[0] as {
    id: string; name: string; email: string; phone: string; avatar_url?: string;
    role: 'shopper' | 'seller' | 'admin'; password_hash: string; is_active: boolean; created_at: string;
  };

  if (!user.is_active) {
    throw new AppError(403, 'ACCOUNT_BANNED', 'Account has been suspended');
  }

  if (!user.password_hash) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Please sign in with OTP or Google for this account');
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid || user.role !== input.role) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email/phone or password');
  }

  const tokens = await generateTokenPair({ id: user.id, role: user.role });
  const { password_hash: _, ...safeUser } = user;
  return { user: safeUser, ...tokens };
}

export async function sendLoginOtp(phone: string) {
  return sendOtp(phone);
}

export async function verifyLoginOtp(phone: string, otp: string, role: 'shopper' | 'seller' | 'admin' = 'shopper') {
  const valid = await verifyOtp(phone, otp);
  if (!valid) {
    throw new AppError(400, 'INVALID_OTP', 'OTP is invalid or expired');
  }

  let result = await db.query(
    `SELECT id, name, email, phone, role, avatar_url, is_active, created_at
     FROM users WHERE phone = $1`,
    [phone]
  );

  if ((!result.rowCount || result.rowCount === 0) && role === 'shopper') {
    result = await db.query(
      `INSERT INTO users (phone, role, name)
       VALUES ($1, 'shopper', $2)
       ON CONFLICT (phone) DO UPDATE SET phone = EXCLUDED.phone
       RETURNING id, name, email, phone, role, avatar_url, is_active, created_at`,
      [phone, `User${phone.slice(-4)}`]
    );
  }

  if (!result.rowCount || result.rowCount === 0 || result.rows[0].role !== role) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'This account cannot sign in through this portal');
  }

  const row = result.rows[0] as {
    id: string; name: string; email?: string; phone: string;
    role: 'shopper' | 'seller' | 'admin'; avatar_url?: string; is_active: boolean; created_at: string;
  };
  if (!row.is_active) throw new AppError(403, 'ACCOUNT_BANNED', 'Account has been suspended');

  const { is_active: _, ...user } = row;
  const tokens = await generateTokenPair({ id: user.id, role: user.role });
  return { user, ...tokens };
}

export async function googleLogin(idToken: string, role: 'shopper' | 'seller') {
  if (!isConfiguredSecret(env.GOOGLE_CLIENT_ID)) {
    throw new AppError(503, 'GOOGLE_AUTH_DISABLED', 'Google auth not configured');
  }

  const ticket = await googleClient.verifyIdToken({ idToken, audience: env.GOOGLE_CLIENT_ID });
  const payload = ticket.getPayload();
  if (!payload?.email) throw new AppError(400, 'INVALID_GOOGLE_TOKEN', 'Could not verify Google token');

  const { email, name, sub: googleId, picture } = payload;

  const result = await db.query(
    `INSERT INTO users (email, name, google_id, avatar_url, role)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (email) DO UPDATE
       SET google_id = EXCLUDED.google_id,
           avatar_url = COALESCE(users.avatar_url, EXCLUDED.avatar_url)
       WHERE users.role = EXCLUDED.role
     RETURNING id, name, email, phone, role, avatar_url, is_active, created_at`,
    [email, name, googleId, picture, role]
  );

  if (!result.rowCount || result.rowCount === 0) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'This account cannot sign in through this portal');
  }

  const row = result.rows[0] as {
    id: string; name: string; email: string; phone?: string;
    role: 'shopper' | 'seller' | 'admin'; avatar_url?: string; is_active: boolean; created_at: string;
  };
  if (!row.is_active) throw new AppError(403, 'ACCOUNT_BANNED', 'Account has been suspended');
  if (row.role !== role) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'This account cannot sign in through this portal');
  }

  const { is_active: _, ...user } = row;
  const tokens = await generateTokenPair({ id: user.id, role: user.role });
  return { user, ...tokens };
}

export async function refreshToken(token: string) {
  const stored = await kvGet(`session:${token}`);
  if (!stored) throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token expired or invalid');

  let payload: JwtPayload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    payload = JSON.parse(stored) as JwtPayload;
  }

  await kvDel(`session:${token}`);
  return generateTokenPair({ id: payload.id, role: payload.role });
}

export async function logout(refreshToken: string): Promise<void> {
  await kvDel(`session:${refreshToken}`);
  logger.info('User logged out, refresh token revoked');
}

export async function forgotPassword(email: string): Promise<void> {
  const result = await db.query('SELECT id FROM users WHERE email = $1', [email]);
  if (!result.rowCount || result.rowCount === 0) return;

  const token = crypto.randomBytes(32).toString('hex');
  await kvSet(`reset:${token}`, result.rows[0].id as string, 900);

  logger.info(`Password reset token generated for ${email}: ${token}`);
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const userId = await kvGet(`reset:${token}`);
  if (!userId) throw new AppError(400, 'INVALID_RESET_TOKEN', 'Reset token is invalid or expired');

  const hash = await bcrypt.hash(newPassword, 12);
  await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, userId]);
  await kvDel(`reset:${token}`);
}
