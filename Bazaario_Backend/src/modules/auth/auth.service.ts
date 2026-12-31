import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { db } from '../../config/db';
import { kvGet, kvSet, kvDel, kvIncr, cacheDel } from '../../config/redis';
import { signAccessToken, signRefreshToken, verifyRefreshToken, JwtPayload } from '../../utils/jwt';
import { sendOtp, verifyOtp } from '../../utils/otp';
import { consumeEmailOtp, issueEmailOtp, normalizeEmail, type EmailOtpPurpose, type EmailOtpRole } from '../../utils/emailOtp';
import { AppError } from '../../middleware/errorHandler';
import { env, isConfiguredSecret } from '../../config/env';
import { logger } from '../../config/logger';
import { uploadPrivateToCloudinary, uploadToCloudinary } from '../../middleware/upload';
import {
  sendAdminNewShopAlertEmail,
  sendLoginAlertEmail,
  sendPasswordChangedEmail,
  sendPasswordResetEmail,
  sendShopApplicationReceivedEmail,
  sendWelcomeEmail,
  fireAndForget,
} from '../../services/email.service';
import { createNotification, notifyAdmins } from '../notifications/notifications.service';
import type {
  RegisterInput,
  LoginInput,
  googleSellerRegistrationSchema,
  GoogleSellerDocumentType,
} from './auth.schema';
import type { z } from 'zod';

const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);
const REFRESH_TTL = 30 * 24 * 60 * 60; // 30 days in seconds

// Per-account login throttling: after LOGIN_MAX_FAILURES failed attempts the
// identifier is locked out until the window expires (generic 429). The counter
// is keyed by a hash of the identifier so emails/phones never sit in Redis keys.
const LOGIN_MAX_FAILURES = 10;
const LOGIN_WINDOW_SECS = 15 * 60;

function loginFailKey(normalizedIdentifier: string): string {
  const hash = crypto.createHash('sha256').update(normalizedIdentifier).digest('hex');
  return `loginfail:${hash}`;
}

// Dummy bcrypt hash (cost 12) compared against when the account does not exist
// or has no password, so response timing does not reveal account existence.
let dummyPasswordHash: string | null = null;
function getDummyPasswordHash(): string {
  if (!dummyPasswordHash) {
    dummyPasswordHash = bcrypt.hashSync('bazaario-timing-equalizer', 12);
  }
  return dummyPasswordHash;
}

/**
 * Revoke all refresh sessions issued before now (used on password reset and
 * forced password change). Enforced at refresh time via the token `iat`.
 */
export async function revokeUserSessions(userId: string): Promise<void> {
  await kvSet(`authz_cutoff:${userId}`, String(Math.floor(Date.now() / 1000)), REFRESH_TTL);
}

async function generateTokenPair(payload: JwtPayload): Promise<{ accessToken: string; refreshToken: string }> {
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  await kvSet(`session:${refreshToken}`, JSON.stringify(payload), REFRESH_TTL);
  return { accessToken, refreshToken };
}

async function verifyGoogleSellerToken(idToken: string) {
  if (!isConfiguredSecret(env.GOOGLE_CLIENT_ID)) {
    throw new AppError(503, 'GOOGLE_AUTH_DISABLED', 'Google auth not configured');
  }

  let ticket;
  try {
    ticket = await googleClient.verifyIdToken({ idToken, audience: env.GOOGLE_CLIENT_ID });
  } catch {
    throw new AppError(401, 'INVALID_GOOGLE_TOKEN', 'Google sign-in credential is invalid or expired');
  }

  const payload = ticket.getPayload();
  if (!payload?.email || !payload.sub || payload.email_verified !== true) {
    throw new AppError(401, 'INVALID_GOOGLE_TOKEN', 'A verified Google email is required');
  }
  return payload;
}

export async function register(input: RegisterInput) {
  const { name, phone, password, role, otp } = input;
  const email = input.email ? normalizeEmail(input.email) : undefined;

  if (email) {
    if (!otp) {
      throw new AppError(400, 'OTP_REQUIRED', 'Please verify your email with the 6-digit OTP before creating your account');
    }
    const existing = await db.query('SELECT id FROM users WHERE LOWER(email) = $1', [email]);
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

  if (email && otp) {
    const verified = await consumeEmailOtp({ email, purpose: 'signup', role, otp });
    if (!verified) {
      throw new AppError(400, 'INVALID_OTP', 'Verification code is invalid or expired. Please request a new OTP.');
    }
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const emailVerified = Boolean(email);

  const result = await db.query(
    `INSERT INTO users (name, email, phone, password_hash, role, email_verified, email_verified_at)
     VALUES ($1, $2, $3, $4, $5, $6, CASE WHEN $6 THEN NOW() ELSE NULL END)
     RETURNING id, name, email, phone, role, avatar_url, email_verified, email_verified_at, created_at`,
    [name.trim(), email ?? null, phone ?? null, passwordHash, role, emailVerified]
  );

  const user = result.rows[0] as { id: string; name?: string; email?: string; role: 'shopper' | 'seller' | 'admin' };
  const tokens = await generateTokenPair({ id: user.id, role: user.role });

  sendWelcomeEmail({ to: user.email, name: user.name, role: user.role });
  fireAndForget(
    createNotification({
      userId: user.id,
      type: 'welcome',
      payload: {
        title: 'Welcome to Bazaario!',
        message:
          user.role === 'seller'
            ? 'Your seller account is ready. Complete shop setup to start selling.'
            : 'Explore verified local shops and deals near you.',
        href: user.role === 'seller' ? '/seller/products' : '/',
      },
    }),
    'register.notification'
  );

  return { user: result.rows[0], ...tokens };
}

export async function login(input: LoginInput) {
  const identifier = input.identifier.trim().replace(/\s+/g, '');
  const normalizedIdentifier = identifier.includes('@') ? identifier.toLowerCase() : identifier;
  const { password } = input;

  const failKey = loginFailKey(normalizedIdentifier);
  const existingFailures = Number((await kvGet(failKey)) ?? 0);
  if (existingFailures >= LOGIN_MAX_FAILURES) {
    throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many failed sign-in attempts. Please wait a few minutes and try again.');
  }
  const recordFailure = async (): Promise<void> => {
    await kvIncr(failKey, LOGIN_WINDOW_SECS);
  };

  const result = await db.query(
    `SELECT id, name, email, phone, role, avatar_url, password_hash, is_active, must_change_password, email_verified, email_verified_at, created_at
     FROM users
     WHERE (LOWER(email) = $1 OR phone = $1)`,
    [normalizedIdentifier]
  );

  if (!result.rowCount || result.rowCount === 0) {
    await bcrypt.compare(password, getDummyPasswordHash()).catch(() => false);
    await recordFailure();
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email/phone or password');
  }

  const user = result.rows[0] as {
    id: string; name: string; email: string; phone: string; avatar_url?: string;
    role: 'shopper' | 'seller' | 'admin'; password_hash: string; is_active: boolean;
    must_change_password?: boolean;
    email_verified?: boolean; email_verified_at?: string | null; created_at: string;
  };

  if (!user.password_hash) {
    await bcrypt.compare(password, getDummyPasswordHash()).catch(() => false);
    await recordFailure();
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email/phone or password');
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid || user.role !== input.role) {
    await recordFailure();
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email/phone or password');
  }

  if (!user.is_active) {
    throw new AppError(403, 'ACCOUNT_BANNED', 'Account has been suspended');
  }

  await kvDel(failKey);
  const tokens = await generateTokenPair({ id: user.id, role: user.role });
  const { password_hash: _, ...safeUser } = user;

  sendLoginAlertEmail({ to: user.email, name: user.name, role: user.role, method: 'password' });
  fireAndForget(
    createNotification({
      userId: user.id,
      type: 'login_alert',
      payload: {
        title: 'New sign-in detected',
        message: `Signed in to your ${user.role} account via password.`,
      },
    }),
    'login.notification'
  );

  return {
    user: safeUser,
    ...tokens,
    must_change_password: Boolean(user.must_change_password),
  };
}

export async function sendLoginOtp(phone: string) {
  return sendOtp(phone);
}

export async function sendEmailVerificationOtp(params: {
  email: string;
  purpose: EmailOtpPurpose;
  role: EmailOtpRole;
  name?: string;
  phone?: string;
}) {
  const email = normalizeEmail(params.email);

  if (params.purpose === 'signup') {
    const existingEmail = await db.query('SELECT id FROM users WHERE LOWER(email) = $1', [email]);
    if (existingEmail.rowCount && existingEmail.rowCount > 0) {
      throw new AppError(409, 'EMAIL_TAKEN', 'This email is already registered. Please sign in instead.');
    }
    if (params.phone) {
      const existingPhone = await db.query('SELECT id FROM users WHERE phone = $1', [params.phone]);
      if (existingPhone.rowCount && existingPhone.rowCount > 0) {
        throw new AppError(409, 'PHONE_TAKEN', 'Phone number already registered');
      }
    }
    const meta = await issueEmailOtp({ email, purpose: 'signup', role: params.role, name: params.name });
    return { message: 'Verification code sent to your email', ...meta };
  }

  // login purpose
  const userRes = await db.query(
    `SELECT id, name, role, is_active
     FROM users
     WHERE LOWER(email) = $1`,
    [email]
  );
  if (!userRes.rowCount || userRes.rowCount === 0) {
    throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'No account found with this email. Please sign up first.');
  }
  const user = userRes.rows[0] as { id: string; name?: string; role: string; is_active: boolean };
  if (user.role !== params.role) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'This account cannot sign in through this portal');
  }
  if (!user.is_active) {
    throw new AppError(403, 'ACCOUNT_BANNED', 'Account has been suspended');
  }

  const meta = await issueEmailOtp({ email, purpose: 'login', role: params.role, name: user.name });
  return { message: 'Sign-in code sent to your email', ...meta };
}

export async function verifyEmailLoginOtp(emailInput: string, otp: string, role: EmailOtpRole) {
  const email = normalizeEmail(emailInput);
  const valid = await consumeEmailOtp({ email, purpose: 'login', role, otp });
  if (!valid) {
    throw new AppError(400, 'INVALID_OTP', 'Verification code is invalid or expired. Please request a new OTP.');
  }

  const result = await db.query(
    `UPDATE users
     SET email_verified = true,
         email_verified_at = COALESCE(email_verified_at, NOW())
     WHERE LOWER(email) = $1
     RETURNING id, name, email, phone, role, avatar_url, is_active, email_verified, email_verified_at, created_at`,
    [email]
  );

  if (!result.rowCount || result.rowCount === 0 || result.rows[0].role !== role) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'This account cannot sign in through this portal');
  }

  const row = result.rows[0] as {
    id: string; name: string; email: string; phone?: string;
    role: 'shopper' | 'seller' | 'admin'; avatar_url?: string; is_active: boolean;
    email_verified?: boolean; email_verified_at?: string | null; created_at: string;
  };
  if (!row.is_active) throw new AppError(403, 'ACCOUNT_BANNED', 'Account has been suspended');

  const { is_active: _, ...user } = row;
  const tokens = await generateTokenPair({ id: user.id, role: user.role });

  sendLoginAlertEmail({ to: user.email, name: user.name, role: user.role, method: 'otp' });
  fireAndForget(
    createNotification({
      userId: user.id,
      type: 'login_alert',
      payload: {
        title: 'New sign-in detected',
        message: `Signed in to your ${user.role} account via Email OTP.`,
      },
    }),
    'verifyEmailLoginOtp.notification'
  );

  return { user, ...tokens };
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
  sendLoginAlertEmail({ to: user.email, name: user.name, role: user.role, method: 'otp' });
  return { user, ...tokens };
}

export async function googleLogin(idToken: string, role: 'shopper' | 'seller') {
  if (!isConfiguredSecret(env.GOOGLE_CLIENT_ID)) {
    throw new AppError(503, 'GOOGLE_AUTH_DISABLED', 'Google auth not configured');
  }

  let ticket;
  try {
    ticket = await googleClient.verifyIdToken({ idToken, audience: env.GOOGLE_CLIENT_ID });
  } catch {
    throw new AppError(401, 'INVALID_GOOGLE_TOKEN', 'Google sign-in credential is invalid or expired');
  }
  const payload = ticket.getPayload();
  if (!payload?.email) throw new AppError(400, 'INVALID_GOOGLE_TOKEN', 'Could not verify Google token');
  if (payload.email_verified !== true) {
    throw new AppError(401, 'INVALID_GOOGLE_TOKEN', 'Google email is not verified');
  }

  const { email, name, sub: googleId, picture } = payload;

  if (role === 'seller') {
    const existing = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.avatar_url, u.is_active, u.created_at, u.google_id
       FROM users u
       WHERE LOWER(u.email) = LOWER($1)
         AND u.role = 'seller'
         AND EXISTS (SELECT 1 FROM shops s WHERE s.owner_id = u.id)`,
      [email]
    );

    if (!existing.rowCount) {
      throw new AppError(
        401,
        'SELLER_REGISTRATION_INCOMPLETE',
        'Complete seller registration before signing in to the seller portal'
      );
    }

    const seller = existing.rows[0] as {
      id: string; name: string; email: string; phone?: string; role: 'seller';
      avatar_url?: string; is_active: boolean; created_at: string; google_id?: string;
    };
    if (!seller.is_active) throw new AppError(403, 'ACCOUNT_BANNED', 'Account has been suspended');
    if (seller.google_id && seller.google_id !== googleId) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'This Google account cannot sign in to this seller account');
    }

    const updated = await db.query(
      `UPDATE users
       SET google_id = COALESCE(google_id, $1),
           avatar_url = COALESCE(avatar_url, $2)
       WHERE id = $3
       RETURNING id, name, email, phone, role, avatar_url, created_at`,
      [googleId, picture ?? null, seller.id]
    );
    const user = updated.rows[0];
    const tokens = await generateTokenPair({ id: seller.id, role: 'seller' });
    sendLoginAlertEmail({ to: seller.email, name: seller.name, role: 'seller', method: 'google' });
    return { user, ...tokens };
  }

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
  sendLoginAlertEmail({ to: user.email, name: user.name, role: user.role, method: 'google' });
  return { user, ...tokens };
}

type GoogleSellerRegistrationInput = z.infer<typeof googleSellerRegistrationSchema>;

export async function registerGoogleSeller(input: GoogleSellerRegistrationInput) {
  const payload = await verifyGoogleSellerToken(input.idToken);

  const email = payload.email?.toLowerCase();
  if (!email) throw new AppError(401, 'INVALID_GOOGLE_TOKEN', 'A verified Google email is required');
  const name = payload.name?.trim();
  if (!name) throw new AppError(400, 'INVALID_GOOGLE_PROFILE', 'Google profile must include your name');

  const client = await db.connect();
  let transactionStarted = false;
  let existingShopId: string | null = null;
  let shopId: string | null = null;
  let applicationCreated = true;
  let user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    role: 'seller';
    avatar_url?: string;
    created_at: string;
  };

  try {
    await client.query('BEGIN');
    transactionStarted = true;
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1)::bigint)', [payload.sub]);

    const existing = await client.query(
      `SELECT id, name, email, phone, role, google_id, is_active
       FROM users WHERE LOWER(email) = $1 OR google_id = $2 FOR UPDATE`,
      [email, payload.sub]
    );

    if (existing.rowCount) {
      if (existing.rowCount > 1) {
        throw new AppError(409, 'ACCOUNT_ROLE_CONFLICT', 'This Google account is linked to another account');
      }
      const current = existing.rows[0] as {
        id: string; name: string | null; email: string; phone: string | null;
        role: 'shopper' | 'seller' | 'admin'; google_id: string | null; is_active: boolean;
      };
      if (!current.is_active) throw new AppError(403, 'ACCOUNT_BANNED', 'Account has been suspended');
      if (current.role === 'admin') {
        throw new AppError(409, 'ACCOUNT_ROLE_CONFLICT', 'This email is already registered as an admin');
      }
      if (current.google_id && current.google_id !== payload.sub) {
        throw new AppError(409, 'GOOGLE_ACCOUNT_MISMATCH', 'This email is linked to a different Google account');
      }
      if (current.phone && current.phone !== input.ownerPhone) {
        throw new AppError(
          409,
          'OWNER_PHONE_MISMATCH',
          'Use the mobile number already registered on this account'
        );
      }

      const existingShop = await client.query(
        'SELECT id, status FROM shops WHERE owner_id = $1 ORDER BY created_at DESC LIMIT 1 FOR UPDATE',
        [current.id]
      );
      if (existingShop.rowCount) {
        if (existingShop.rows[0].status !== 'pending') {
          throw new AppError(
            409,
            'SELLER_ALREADY_REGISTERED',
            'This application has already been reviewed and cannot be submitted again'
          );
        }
        existingShopId = existingShop.rows[0].id as string;
        shopId = existingShopId;
        applicationCreated = false;
      }

      if (!current.phone) {
        const phoneOwner = await client.query('SELECT id FROM users WHERE phone = $1', [input.ownerPhone]);
        if (phoneOwner.rowCount) {
          throw new AppError(409, 'PHONE_TAKEN', 'Phone number already registered');
        }
      }

      const updated = await client.query(
        `UPDATE users
         SET email = CASE WHEN google_id = $3 THEN $4 ELSE email END,
             name = COALESCE(name, $1),
             phone = COALESCE(phone, $2),
             google_id = COALESCE(google_id, $3),
             avatar_url = COALESCE(avatar_url, $5),
             role = 'seller'
         WHERE id = $6
         RETURNING id, name, email, phone, role, avatar_url, created_at`,
        [name, input.ownerPhone, payload.sub, email, payload.picture ?? null, current.id]
      );
      user = updated.rows[0] as typeof user;
    } else {
      const phoneOwner = await client.query('SELECT id FROM users WHERE phone = $1', [input.ownerPhone]);
      if (phoneOwner.rowCount) {
        throw new AppError(409, 'PHONE_TAKEN', 'Phone number already registered');
      }

      const inserted = await client.query(
        `INSERT INTO users (email, name, phone, google_id, avatar_url, role)
         VALUES ($1, $2, $3, $4, $5, 'seller')
         RETURNING id, name, email, phone, role, avatar_url, created_at`,
        [email, name, input.ownerPhone, payload.sub, payload.picture ?? null]
      );
      user = inserted.rows[0] as typeof user;
    }

    const category = await client.query('SELECT id FROM categories WHERE slug = $1 LIMIT 1', [
      input.shop.category,
    ]);
    const categoryId = category.rows[0]?.id;
    if (!categoryId) {
      throw new AppError(400, 'INVALID_CATEGORY', 'Selected shop category is unavailable');
    }

    const shopValues = [
      input.shop.name,
      categoryId,
      input.shop.phone,
      input.shop.address,
      input.shop.city,
      input.shop.pincode,
      input.shop.open_time,
      input.shop.close_time,
      input.shop.has_delivery,
      input.shop.has_pickup,
      input.documents?.shop_front ?? null,
      input.shop.gstin ?? null,
      input.shop.pan_number,
      input.shop.aadhaar_number,
      input.shop.bank_account,
      input.shop.ifsc_code,
    ];

    if (existingShopId) {
      const updatedShop = await client.query(
        `UPDATE shops
         SET name = $1, category_id = $2, phone = $3, address = $4, city = $5,
             pincode = $6, open_time = $7, close_time = $8, has_delivery = $9,
             has_pickup = $10, photo_url = COALESCE($11, photo_url), gstin = $12,
             pan_number = $13, aadhaar_number = $14, bank_account = $15, ifsc_code = $16
         WHERE id = $17 AND owner_id = $18 AND status = 'pending'
         RETURNING id`,
        [...shopValues, existingShopId, user.id]
      );
      if (!updatedShop.rowCount) {
        throw new AppError(409, 'SELLER_APPLICATION_CHANGED', 'The application status changed; refresh and try again');
      }
    } else {
      const insertedShop = await client.query(
        `INSERT INTO shops (
           owner_id, name, category_id, phone, address, city, pincode,
           open_time, close_time, has_delivery, has_pickup, photo_url, gstin,
           pan_number, aadhaar_number, bank_account, ifsc_code, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, 'pending')
         RETURNING id`,
        [user.id, ...shopValues]
      );
      shopId = insertedShop.rows[0].id as string;
    }

    if (!shopId) {
      throw new AppError(500, 'SHOP_APPLICATION_NOT_SAVED', 'Seller application could not be saved');
    }

    for (const [docType, fileUrl] of Object.entries(input.documents ?? {})) {
      if (!fileUrl) continue;
      await client.query(
        `INSERT INTO kyc_documents (shop_id, doc_type, file_url, cloudinary_public_id, status)
         VALUES ($1, $2, $3, $4, 'pending')
         ON CONFLICT (shop_id, doc_type)
         DO UPDATE SET file_url = EXCLUDED.file_url,
                       cloudinary_public_id = EXCLUDED.cloudinary_public_id,
                       status = 'pending'`,
        [shopId, docType, fileUrl, input.document_public_ids?.[docType as GoogleSellerDocumentType] ?? null]
      );
    }

    await client.query('COMMIT');
    transactionStarted = false;
    await cacheDel('admin:dashboard:stats');
    if (existingShopId) {
      await cacheDel(`shop:v2:${existingShopId}`);
    }
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        logger.error('Failed to roll back seller registration transaction', {
          error: rollbackError instanceof Error ? rollbackError.message : String(rollbackError),
        });
      }
    }
    throw error;
  } finally {
    client.release();
  }

  const tokens = await generateTokenPair({ id: user.id, role: 'seller' });

  sendWelcomeEmail({ to: user.email, name: user.name, role: 'seller' });
  sendShopApplicationReceivedEmail({ to: user.email, ownerName: user.name, shopName: input.shop.name });
  fireAndForget(
    createNotification({
      userId: user.id,
      type: 'shop_application_submitted',
      payload: {
        title: applicationCreated ? 'Shop application submitted' : 'Shop application updated',
        message: `${input.shop.name} is under review by our team.`,
        href: '/seller/verification',
      },
    }),
    'registerGoogleSeller.notification'
  );
  fireAndForget(
    notifyAdmins({
      type: 'new_shop_application',
      payload: {
        title: 'New shop awaiting approval',
        message: `${input.shop.name} (${input.shop.city}) submitted KYC documents.`,
        shopId,
        href: '/admin/approvals',
      },
    }).then((admins) => {
      for (const admin of admins) {
        sendAdminNewShopAlertEmail({
          to: admin.email,
          shopName: input.shop.name,
          ownerName: user.name,
          ownerEmail: user.email,
          city: input.shop.city,
        });
      }
    }),
    'registerGoogleSeller.adminNotify'
  );

  return { user, ...tokens, applicationCreated };
}

export async function uploadGoogleSellerDocument(
  idToken: string,
  docType: GoogleSellerDocumentType,
  file?: Express.Multer.File
) {
  await verifyGoogleSellerToken(idToken);
  if (!file) throw new AppError(400, 'FILE_REQUIRED', 'Choose an image to upload');
  if (docType === 'shop_front') {
    return { file_url: await uploadToCloudinary(file.buffer, file.originalname, file.mimetype) };
  }
  const uploaded = await uploadPrivateToCloudinary(file.buffer, file.mimetype);
  return { file_url: uploaded.fileUrl, public_id: uploaded.publicId };
}

export async function refreshToken(token: string) {
  const stored = await kvGet(`session:${token}`);
  if (!stored) throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token expired or invalid');

  let payload: JwtPayload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    await kvDel(`session:${token}`);
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token expired or invalid');
  }

  // Sessions issued before a password reset / forced change are revoked.
  const cutoff = await kvGet(`authz_cutoff:${payload.id}`);
  if (cutoff && payload.iat && payload.iat < Number(cutoff)) {
    await kvDel(`session:${token}`);
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Session revoked. Please sign in again.');
  }

  // Re-check account state and role on every refresh so suspension or role
  // changes take effect immediately instead of at stored-token issuance time.
  const userRes = await db.query('SELECT role, is_active FROM users WHERE id = $1', [payload.id]);
  const current = userRes.rows[0] as { role: JwtPayload['role']; is_active: boolean } | undefined;
  if (!current || !current.is_active) {
    await kvDel(`session:${token}`);
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Session revoked. Please sign in again.');
  }

  await kvDel(`session:${token}`);
  return generateTokenPair({ id: payload.id, role: current.role });
}

export async function logout(refreshToken: string): Promise<void> {
  await kvDel(`session:${refreshToken}`);
  logger.info('User logged out, refresh token revoked');
}

export async function forgotPassword(emailInput: string): Promise<void> {
  const email = normalizeEmail(emailInput);

  // Per-email hourly cap (silent) to prevent password-reset mail bombing.
  const capKey = `resetreq:${crypto.createHash('sha256').update(email).digest('hex')}`;
  const sends = await kvIncr(capKey, 60 * 60);
  if (sends > 5) return;

  const result = await db.query('SELECT id, name, email FROM users WHERE LOWER(email) = $1', [email]);
  if (!result.rowCount || result.rowCount === 0) return;

  const user = result.rows[0] as { id: string; name?: string; email: string };
  const token = crypto.randomBytes(32).toString('hex');
  await kvSet(`reset:${token}`, user.id, 900);

  sendPasswordResetEmail({ to: user.email, name: user.name, token });
  logger.info(`Password reset email dispatched for ${email}`);
}

/**
 * Shopper requests conversion to a Seller account from account settings.
 * Stores the request timestamp (shown as a badge in Super Admin → Users)
 * and notifies all admins. Actual conversion happens in the admin panel
 * (convertUserToSeller), which emails login credentials.
 *
 * If migration 022 has not been applied yet (seller_requested_at column
 * missing → Postgres 42703), returns a clear 503 instead of an opaque 500.
 * Fix: run `npm run migrate:up` in Bazaario_Backend.
 */
export async function requestSellerConversion(userId: string) {
  let user:
    | {
        id: string;
        name: string;
        email: string;
        role: string;
        is_active: boolean;
        seller_requested_at: string | null;
      }
    | undefined;

  try {
    const res = await db.query(
      'SELECT id, name, email, role, is_active, seller_requested_at FROM users WHERE id = $1',
      [userId]
    );
    user = res.rows[0] as typeof user;
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'Account not found');
    if (user.role === 'seller') {
      throw new AppError(400, 'ALREADY_SELLER', 'Your account is already a seller account');
    }
    if (user.role === 'admin') {
      throw new AppError(400, 'INVALID_ROLE', 'Admin accounts cannot request seller conversion');
    }
    if (!user.is_active) {
      throw new AppError(400, 'ACCOUNT_BLOCKED', 'This account is blocked');
    }
    if (user.seller_requested_at) {
      const ageMs = Date.now() - new Date(user.seller_requested_at).getTime();
      if (ageMs < 30 * 24 * 60 * 60 * 1000) {
        throw new AppError(409, 'REQUEST_PENDING', 'Seller request already sent. Our team will review it soon.');
      }
    }

    await db.query('UPDATE users SET seller_requested_at = NOW() WHERE id = $1', [userId]);
  } catch (err) {
    if ((err as { code?: string }).code === '42703') {
      throw new AppError(
        503,
        'FEATURE_SETUP_PENDING',
        'Seller request setup is in progress. Please try again in a little while.'
      );
    }
    throw err;
  }

  fireAndForget(
    notifyAdmins({
      type: 'seller_conversion_requested',
      payload: {
        title: 'Seller conversion request',
        message: `${user.name} (${user.email}) ne Seller account ke liye request bheji hai. Users page se convert karein.`,
        userId: user.id,
        userEmail: user.email,
        href: '/admin/users',
      },
    }),
    'requestSellerConversion.notifyAdmins'
  );

  return { requested: true, requested_at: new Date().toISOString() };
}

export async function setPasswordAfterApproval(userId: string, currentPassword: string, newPassword: string): Promise<void> {
  const result = await db.query(
    'SELECT id, password_hash, must_change_password FROM users WHERE id = $1',
    [userId]
  );
  if (!result.rowCount) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');

  const user = result.rows[0] as { id: string; password_hash: string; must_change_password: boolean };

  if (!user.must_change_password) {
    throw new AppError(400, 'NOT_REQUIRED', 'Password change is not required for this account');
  }

  const valid = await bcrypt.compare(currentPassword, user.password_hash);
  if (!valid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'The temporary password you entered is incorrect');
  }

  const hash = await bcrypt.hash(newPassword, 12);
  await db.query(
    'UPDATE users SET password_hash = $1, must_change_password = false WHERE id = $2',
    [hash, userId]
  );
  await revokeUserSessions(userId);
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const userId = await kvGet(`reset:${token}`);
  if (!userId) throw new AppError(400, 'INVALID_RESET_TOKEN', 'Reset token is invalid or expired');

  const hash = await bcrypt.hash(newPassword, 12);
  const updated = await db.query(
    'UPDATE users SET password_hash = $1 WHERE id = $2 RETURNING name, email',
    [hash, userId]
  );
  await kvDel(`reset:${token}`);
  await revokeUserSessions(userId);

  const user = updated.rows[0] as { name?: string; email?: string } | undefined;
  sendPasswordChangedEmail({ to: user?.email, name: user?.name });
  fireAndForget(
    createNotification({
      userId,
      type: 'password_changed',
      payload: {
        title: 'Password updated',
        message: 'Your account password was changed successfully.',
      },
    }),
    'resetPassword.notification'
  );
}
