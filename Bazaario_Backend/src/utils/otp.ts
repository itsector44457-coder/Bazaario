import crypto from 'crypto';
import axios from 'axios';
import { kvGet, kvSet, kvDel } from '../config/redis';
import { env, isConfiguredSecret } from '../config/env';
import { logger } from '../config/logger';

const OTP_TTL = 300; // 5 minutes
const OTP_MAX_ATTEMPTS = 5;

function generateOtp(): string {
  return crypto.randomInt(100000, 999999).toString();
}

function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

export async function sendOtp(phone: string): Promise<{ devOtp?: string }> {
  const otp = generateOtp();
  const hashed = hashOtp(otp);

  await kvSet(`otp:${phone}`, JSON.stringify({ hash: hashed, attempts: 0 }), OTP_TTL);

  if (isConfiguredSecret(env.MSG91_AUTH_KEY)) {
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
      if (env.NODE_ENV !== 'development') {
        throw new Error('Failed to send OTP');
      }
    }
  }

  logger.info(`[DEV] OTP for ${phone}: ${otp}`);
  return env.NODE_ENV === 'development' ? { devOtp: otp } : {};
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
  if (inputHash !== hash) {
    await kvSet(`otp:${phone}`, JSON.stringify({ hash, attempts: attempts + 1 }), OTP_TTL);
    return false;
  }

  await kvDel(`otp:${phone}`);
  return true;
}
