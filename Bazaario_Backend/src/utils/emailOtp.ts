import crypto from 'crypto';
import { db } from '../config/db';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import { logger } from '../config/logger';
import { isEmailConfigured, sendEmailOtpEmail } from '../services/email.service';

export type EmailOtpPurpose = 'signup' | 'login';
export type EmailOtpRole = 'shopper' | 'seller';

const OTP_TTL_SECONDS = 10 * 60; // 10 minutes
const OTP_COOLDOWN_SECONDS = 30;
const OTP_MAX_ATTEMPTS = 5;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function generateOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

function hashEmailOtp(email: string, purpose: EmailOtpPurpose, role: EmailOtpRole, otp: string): string {
  return crypto
    .createHmac('sha256', env.JWT_SECRET)
    .update(`${email}:${purpose}:${role}:${otp}`)
    .digest('hex');
}

function hashesMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function issueEmailOtp(params: {
  email: string;
  purpose: EmailOtpPurpose;
  role: EmailOtpRole;
  name?: string | null;
}): Promise<{ expiresInSeconds: number; cooldownSeconds: number; devOtp?: string }> {
  const email = normalizeEmail(params.email);

  // Enforce resend cooldown against most recent active OTP
  const recentRes = await db.query(
    `SELECT created_at
     FROM email_otps
     WHERE LOWER(email) = $1 AND purpose = $2 AND role = $3
     ORDER BY created_at DESC
     LIMIT 1`,
    [email, params.purpose, params.role]
  );

  if (recentRes.rowCount && recentRes.rowCount > 0) {
    const lastCreated = new Date(recentRes.rows[0].created_at as string).getTime();
    const elapsedSeconds = Math.floor((Date.now() - lastCreated) / 1000);
    if (elapsedSeconds < OTP_COOLDOWN_SECONDS) {
      const waitSeconds = OTP_COOLDOWN_SECONDS - elapsedSeconds;
      throw new AppError(
        429,
        'OTP_COOLDOWN',
        `Please wait ${waitSeconds} second${waitSeconds === 1 ? '' : 's'} before requesting another code.`
      );
    }
  }

  // Opportunistic cleanup of old OTP rows (older than 24h)
  void db
    .query(`DELETE FROM email_otps WHERE expires_at < NOW() - INTERVAL '1 day'`)
    .catch((err) => logger.debug('email_otps cleanup skipped', { error: String(err) }));

  const otp = generateOtp();
  const otpHash = hashEmailOtp(email, params.purpose, params.role, otp);

  // Invalidate older unconsumed codes for this email/purpose/role
  await db.query(
    `UPDATE email_otps
     SET consumed_at = NOW()
     WHERE LOWER(email) = $1 AND purpose = $2 AND role = $3 AND consumed_at IS NULL`,
    [email, params.purpose, params.role]
  );

  const inserted = await db.query(
    `INSERT INTO email_otps (email, purpose, role, otp_hash, expires_at)
     VALUES ($1, $2, $3, $4, NOW() + make_interval(secs => $5))
     RETURNING id`,
    [email, params.purpose, params.role, otpHash, OTP_TTL_SECONDS]
  );
  const otpId = inserted.rows[0].id as string;

  // Must await email delivery (critical on Vercel serverless where background tasks get frozen)
  if (!isEmailConfigured()) {
    if (env.NODE_ENV === 'development') {
      logger.warn(`[DEV] SMTP unconfigured — Email OTP for ${email} (${params.purpose}/${params.role}): ${otp}`);
      return {
        expiresInSeconds: OTP_TTL_SECONDS,
        cooldownSeconds: OTP_COOLDOWN_SECONDS,
        devOtp: otp,
      };
    }
    await db.query('DELETE FROM email_otps WHERE id = $1', [otpId]);
    throw new AppError(
      503,
      'EMAIL_SERVICE_UNAVAILABLE',
      'Email verification service is not configured. Please try again later.'
    );
  }

  const sent = await sendEmailOtpEmail({
    to: email,
    name: params.name,
    otp,
    purpose: params.purpose,
    role: params.role,
    expiresMinutes: OTP_TTL_SECONDS / 60,
  });

  if (!sent) {
    await db.query('DELETE FROM email_otps WHERE id = $1', [otpId]);
    throw new AppError(
      502,
      'EMAIL_SEND_FAILED',
      'Could not send the verification email. Please check the email address and try again.'
    );
  }

  return {
    expiresInSeconds: OTP_TTL_SECONDS,
    cooldownSeconds: OTP_COOLDOWN_SECONDS,
  };
}

export async function consumeEmailOtp(params: {
  email: string;
  purpose: EmailOtpPurpose;
  role: EmailOtpRole;
  otp: string;
}): Promise<boolean> {
  const email = normalizeEmail(params.email);
  const code = params.otp.trim();
  if (!/^\d{6}$/.test(code)) return false;

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    const res = await client.query(
      `SELECT id, otp_hash, attempts, expires_at
       FROM email_otps
       WHERE LOWER(email) = $1
         AND purpose = $2
         AND role = $3
         AND consumed_at IS NULL
       ORDER BY created_at DESC
       LIMIT 1
       FOR UPDATE`,
      [email, params.purpose, params.role]
    );

    if (!res.rowCount || res.rowCount === 0) {
      await client.query('COMMIT');
      return false;
    }

    const row = res.rows[0] as {
      id: string;
      otp_hash: string;
      attempts: number;
      expires_at: string;
    };

    const isExpired = new Date(row.expires_at).getTime() <= Date.now();
    if (isExpired || row.attempts >= OTP_MAX_ATTEMPTS) {
      await client.query('UPDATE email_otps SET consumed_at = NOW() WHERE id = $1', [row.id]);
      await client.query('COMMIT');
      return false;
    }

    const expectedHash = hashEmailOtp(email, params.purpose, params.role, code);
    if (!hashesMatch(expectedHash, row.otp_hash)) {
      const nextAttempts = row.attempts + 1;
      if (nextAttempts >= OTP_MAX_ATTEMPTS) {
        await client.query(
          'UPDATE email_otps SET attempts = $1, consumed_at = NOW() WHERE id = $2',
          [nextAttempts, row.id]
        );
      } else {
        await client.query('UPDATE email_otps SET attempts = $1 WHERE id = $2', [nextAttempts, row.id]);
      }
      await client.query('COMMIT');
      return false;
    }

    await client.query('UPDATE email_otps SET consumed_at = NOW() WHERE id = $1', [row.id]);
    await client.query('COMMIT');
    return true;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // ignore rollback failure
    }
    throw err;
  } finally {
    client.release();
  }
}
