import crypto from 'crypto';
import { env } from '../config/env';

/**
 * AES-256-GCM encryption for secrets stored in the database
 * (e.g. the Super Admin "connect your own email" SMTP password).
 * Key is derived from JWT_SECRET so no extra env var is needed.
 */
function getKey(): Buffer {
  return crypto.createHash('sha256').update(env.JWT_SECRET).digest();
}

const PREFIX = 'enc:v1:';

export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptSecret(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith(PREFIX)) return value; // legacy plain value
  try {
    const [, , ivB64, tagB64, dataB64] = value.split(':');
    const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), Buffer.from(ivB64, 'base64'));
    decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
    return Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

/** Safe display hint — never returns the real secret. */
export function maskSecret(value: string | null | undefined): string {
  if (!value) return '';
  return '••••••••••';
}
