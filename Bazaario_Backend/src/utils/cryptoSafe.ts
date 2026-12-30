import crypto from 'crypto';

/**
 * Constant-time comparison for hex-encoded secrets/signatures (HMAC digests,
 * OTP hashes). Avoids leaking matching-prefix information through timing.
 * Returns false (without throwing) when lengths differ.
 */
export function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
