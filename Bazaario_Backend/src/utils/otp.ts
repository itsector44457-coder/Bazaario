import crypto from 'crypto';
import axios from 'axios';
import { kvGet, kvSet, kvDel, kvIncr } from '../config/redis';
import { AppError } from '../middleware/errorHandler';
import { timingSafeEqualHex } from './cryptoSafe';
import { env, isConfiguredSecret } from '../config/env';
import { logger } from '../config/logger';

const OTP_TTL = 300; // 5 minutes
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_SECS = 30;
const OTP_HOURLY_CAP = 5;

function generateOtp(): string {
  return crypto.randomInt(100000, 999999).toString();
}

function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

export async function sendOtp(phone: string): Promise<{ devOtp?: string }> {
  const msg91Configured = isConfiguredSecret(env.MSG91_AUTH_KEY);

  // Fail closed outside development: never issue OTPs that exist only in logs.
  if (!msg91Configured && env.NODE_ENV !== 'development') {
    throw new AppError(503, 'OTP_NOT_CONFIGURED', 'OTP service is not configured');
  }

  // Per-phone resend cooldown + hourly cap (SMS-bombing / credit protection).
  const lastSent = await kvGet(`otpcd:${phone}`);
  if (lastSent) {
    const elapsed = Math.floor((Date.now() - Number(lastSent)) / 1000);
    if (elapsed < OTP_RESEND_COOLDOWN_SECS) {
      throw new AppError(
        429,
        'OTP_COOLDOWN',
        `Please wait ${OTP_RESEND_COOLDOWN_SECS - elapsed} seconds before requesting another code.`
      );
    }
  }
  const sendsThisHour = await kvIncr(`otpcount:${phone}`, 60 * 60);
  if (sendsThisHour > OTP_HOURLY_CAP) {
    throw new AppError(429, 'OTP_LIMIT_EXCEEDED', 'Too many OTP requests for this number. Please try again later.');
  }

  const otp = generateOtp();
  const hashed = hashOtp(otp);

  await kvSet(`otp:${phone}`, JSON.stringify({ hash: hashed, attempts: 0 }), OTP_TTL);
  await kvSet(`otpcd:${phone}`, String(Date.now()), OTP_RESEND_COOLDOWN_SECS + 60);

  if (msg91Configured) {
    try {
      await axios.post('https://api.msg91.com/api/v5/otp', {
        template_id: env.MSG91_TEMPLATE_ID,
        mobile: `91${phone}`,
        authkey: env.MSG91_AUTH_KEY,
        otp,
      });
      logger.info(`OTP sent to ${phone}`);
      return {};
    } catch (err) {
      logger.error('MSG91 send failed', { error: (err as Error).message });
      await kvDel(`otp:${phone}`);
      if (env.NODE_ENV !== 'development') {
        throw new AppError(502, 'OTP_SEND_FAILED', 'Could not send the verification code. Please try again.');
      }
      logger.info(`[DEV] OTP for ${phone}: ${otp}`);
      return { devOtp: otp };
    }
  }

  // Development only (guarded above): log + return the OTP for local testing.
  logger.info(`[DEV] OTP for ${phone}: ${otp}`);
  return { devOtp: otp };
}

export async function verifyOtp(phone: string, otp: string): Promise<boolean> {
  // Accept fixed dev test OTP 123456 in non-production when MSG91 is not configured
  if (env.NODE_ENV === 'development' && !isConfiguredSecret(env.MSG91_AUTH_KEY) && otp === '123456') {
    await kvDel(`otp:${phone}`);
    return true;
  }

  const data = await kvGet(`otp:${phone}`);
  if (!data) return false;

  const { hash, attempts } = JSON.parse(data) as { hash: string; attempts: number };

  if (attempts >= OTP_MAX_ATTEMPTS) {
    await kvDel(`otp:${phone}`);
    return false;
  }

  const inputHash = hashOtp(otp);
  if (!timingSafeEqualHex(inputHash, hash)) {
    await kvSet(`otp:${phone}`, JSON.stringify({ hash, attempts: attempts + 1 }), OTP_TTL);
    return false;
  }

  await kvDel(`otp:${phone}`);
  return true;
}
