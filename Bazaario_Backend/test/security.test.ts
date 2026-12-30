/**
 * Security regression tests (node:test, no framework dependency).
 *
 * Run with: npm test   (backend package.json sets the required dummy env)
 *
 * Covers: timing-safe signature comparison, JWT access/refresh token-type
 * separation (the refresh-as-bearer regression), and Razorpay webhook
 * signature enforcement for both payment flows. No database is contacted:
 * webhook tests only exercise the pre-DB signature/event-filter paths.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { timingSafeEqualHex } from '../src/utils/cryptoSafe';
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '../src/utils/jwt';
import { handleWebhook } from '../src/modules/payments/payments.service';
import { handleRazorpayWebhook } from '../src/modules/subscriptions/subscriptions.service';

const TEST_JWT_SECRET = 'test-only-jwt-secret-for-unit-tests-0123456789';
const TEST_WEBHOOK_SECRET = 'test-webhook-secret';
const user = { id: '11111111-1111-1111-1111-111111111111', role: 'shopper' as const };

function hmacHex(secret: string, data: string | Buffer): string {
  return crypto.createHmac('sha256', secret).update(data).digest('hex');
}

// ── timingSafeEqualHex ────────────────────────────────────────────────────────

test('timingSafeEqualHex: identical digests match', () => {
  const a = hmacHex('s3cret', 'payload');
  assert.equal(timingSafeEqualHex(a, a), true);
});

test('timingSafeEqualHex: different digests do not match', () => {
  assert.equal(timingSafeEqualHex(hmacHex('s3cret', 'a'), hmacHex('s3cret', 'b')), false);
});

test('timingSafeEqualHex: different lengths do not match (no throw)', () => {
  assert.equal(timingSafeEqualHex('abcd', 'abcdef'), false);
  assert.equal(timingSafeEqualHex('', 'abcd'), false);
});

// ── JWT token-type separation ─────────────────────────────────────────────────

test('access token verifies as access, not as refresh', () => {
  const token = signAccessToken(user);
  assert.equal(verifyAccessToken(token).id, user.id);
  assert.throws(() => verifyRefreshToken(token));
});

test('refresh token cannot be used as a bearer access token', () => {
  const token = signRefreshToken(user);
  assert.equal(verifyRefreshToken(token).id, user.id);
  assert.throws(() => verifyAccessToken(token));
});

test('legacy typeless tokens are accepted during the documented sunset window', () => {
  const legacy = jwt.sign({ ...user }, TEST_JWT_SECRET, { expiresIn: '15m' });
  assert.equal(verifyAccessToken(legacy).id, user.id);
  assert.equal(verifyRefreshToken(legacy).id, user.id);
});

test('forged token (wrong secret) is rejected by both verifiers', () => {
  const forged = jwt.sign({ ...user, type: 'access' }, 'attacker-controlled-secret-0000000000', {
    expiresIn: '15m',
  });
  assert.throws(() => verifyAccessToken(forged));
  assert.throws(() => verifyRefreshToken(forged));
});

// ── Razorpay order-payment webhook ────────────────────────────────────────────

test('payments webhook rejects an invalid signature', async () => {
  const body = Buffer.from(JSON.stringify({ event: 'payment.captured' }));
  await assert.rejects(
    () => handleWebhook(body, hmacHex('wrong-secret', body)),
    (err: unknown) => (err as { code?: string }).code === 'INVALID_WEBHOOK_SIGNATURE'
  );
});

test('payments webhook rejects a missing signature', async () => {
  const body = Buffer.from(JSON.stringify({ event: 'payment.captured' }));
  await assert.rejects(
    () => handleWebhook(body, ''),
    (err: unknown) => (err as { code?: string }).code === 'INVALID_WEBHOOK_SIGNATURE'
  );
});

test('payments webhook accepts a valid signature for unhandled events (no DB hit)', async () => {
  const body = Buffer.from(JSON.stringify({ event: 'order.paid' }));
  await assert.doesNotReject(() => handleWebhook(body, hmacHex(TEST_WEBHOOK_SECRET, body)));
});

// ── Razorpay subscription webhook ─────────────────────────────────────────────

test('subscriptions webhook rejects an invalid signature', async () => {
  const body = Buffer.from(JSON.stringify({ event: 'payment.captured' }));
  await assert.rejects(
    () => handleRazorpayWebhook(body, hmacHex('wrong-secret', body)),
    (err: unknown) => (err as { code?: string }).code === 'INVALID_WEBHOOK_SIGNATURE'
  );
});

test('subscriptions webhook accepts a valid signature for unhandled events (no DB hit)', async () => {
  const body = Buffer.from(JSON.stringify({ event: 'order.paid' }));
  await assert.doesNotReject(() =>
    handleRazorpayWebhook(body, hmacHex(TEST_WEBHOOK_SECRET, body))
  );
});
