import crypto from 'crypto';
import Razorpay from 'razorpay';
import { db } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { env, isConfiguredSecret } from '../../config/env';

function getRazorpay(): Razorpay | null {
  if (!isConfiguredSecret(env.RAZORPAY_KEY_ID) || !isConfiguredSecret(env.RAZORPAY_KEY_SECRET)) {
    return null;
  }
  return new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET });
}

function getPayuBaseUrl(): string {
  return env.PAYU_MODE === 'prod'
    ? 'https://secure.payu.in/_payment'
    : 'https://test.payu.in/_payment';
}

function generatePayUHash(params: {
  key: string;
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  salt: string;
}): string {
  const hashString = [
    params.key,
    params.txnid,
    params.amount,
    params.productinfo,
    params.firstname,
    params.email,
    '', '', '', '', '', '', '', '', '', '', // udf1–udf10
    params.salt,
  ].join('|');
  return crypto.createHash('sha512').update(hashString).digest('hex');
}

function verifyPayUResponseHash(body: Record<string, string>, salt: string): boolean {
  const correctHashString = [
    salt,
    body.status ?? '',
    body.udf10 ?? '',
    body.udf9 ?? '',
    body.udf8 ?? '',
    body.udf7 ?? '',
    body.udf6 ?? '',
    body.udf5 ?? '',
    body.udf4 ?? '',
    body.udf3 ?? '',
    body.udf2 ?? '',
    body.udf1 ?? '',
    body.email ?? '',
    body.firstname ?? '',
    body.productinfo ?? '',
    body.amount ?? '',
    body.txnid ?? '',
    body.key ?? '',
  ].join('|');
  const expected = crypto.createHash('sha512').update(correctHashString).digest('hex');
  return expected === body.hash;
}

export async function createRazorpayOrder(orderId: string, userId: string) {
  const result = await db.query(
    'SELECT id, total, shopper_id FROM orders WHERE id = $1 AND shopper_id = $2',
    [orderId, userId]
  );
  if (!result.rowCount) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');

  const order = result.rows[0] as { id: string; total: number };
  const razorpay = getRazorpay();

  if (!razorpay) {
    throw new AppError(503, 'PAYMENT_NOT_CONFIGURED', 'Razorpay is not configured for online payments');
  }

  const rzpOrder = await razorpay.orders.create({
    amount: Math.round(Number(order.total) * 100),
    currency: 'INR',
    receipt: order.id,
  });

  await db.query('UPDATE orders SET razorpay_order_id = $1 WHERE id = $2', [rzpOrder.id, orderId]);

  return {
    razorpay_order_id: rzpOrder.id,
    amount: rzpOrder.amount,
    currency: rzpOrder.currency,
    key: env.RAZORPAY_KEY_ID,
  };
}

export async function verifyPayment(data: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}) {
  if (!isConfiguredSecret(env.RAZORPAY_KEY_SECRET)) {
    throw new AppError(503, 'PAYMENT_NOT_CONFIGURED', 'Razorpay not configured');
  }

  const body = `${data.razorpay_order_id}|${data.razorpay_payment_id}`;
  const expectedSignature = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');

  if (expectedSignature !== data.razorpay_signature) {
    throw new AppError(400, 'INVALID_SIGNATURE', 'Payment signature verification failed');
  }

  await db.query(
    `UPDATE orders SET payment_status = 'paid', status = 'confirmed'
     WHERE razorpay_order_id = $1`,
    [data.razorpay_order_id]
  );

  return { verified: true };
}

export async function handleWebhook(rawBody: Buffer, signature: string): Promise<void> {
  if (!isConfiguredSecret(env.RAZORPAY_WEBHOOK_SECRET)) {
    throw new AppError(503, 'PAYMENT_NOT_CONFIGURED', 'Razorpay webhook secret is not configured');
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  if (expectedSignature !== signature) {
    throw new AppError(400, 'INVALID_WEBHOOK_SIGNATURE', 'Webhook signature invalid');
  }

  const event = JSON.parse(rawBody.toString()) as {
    event: string;
    payload?: { payment?: { entity?: { order_id?: string } } };
  };

  if (event.event === 'payment.captured') {
    const orderId = event.payload?.payment?.entity?.order_id;
    if (orderId) {
      await db.query(
        `UPDATE orders SET payment_status = 'paid', status = 'confirmed'
         WHERE razorpay_order_id = $1 AND payment_status = 'pending'`,
        [orderId]
      );
    }
  }
}

export async function createPayUOrder(orderId: string, userId: string) {
  const result = await db.query(
    'SELECT id, total, shopper_id FROM orders WHERE id = $1 AND shopper_id = $2',
    [orderId, userId]
  );
  if (!result.rowCount) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');

  const order = result.rows[0] as { id: string; total: number };

  const userResult = await db.query(
    `SELECT name, email, phone FROM users WHERE id = $1`,
    [userId]
  );
  if (!userResult.rowCount) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  const user = userResult.rows[0] as { name: string; email: string; phone: string };

  const txnid = `BZ-ORD-${Date.now()}-${orderId.slice(0, 6).toUpperCase()}`;
  const amount = Number(order.total).toFixed(2);
  const firstname = (user.name ?? 'Customer').split(' ')[0];
  const email = user.email ?? 'customer@bazaario.com';
  const phone = user.phone ?? '9999999999';

  const merchantKey = env.PAYU_MERCHANT_KEY;
  const merchantSalt = env.PAYU_MERCHANT_SALT;
  const key = isConfiguredSecret(merchantKey) ? merchantKey : 'test_key';
  const salt = isConfiguredSecret(merchantSalt) ? merchantSalt : 'test_salt';

  const surl = `${env.API_BASE_URL}/api/v1/payments/payu-callback`;
  const furl = `${env.API_BASE_URL}/api/v1/payments/payu-callback`;

  const hash = generatePayUHash({
    key,
    txnid,
    amount,
    productinfo: `Bazaario Order ${order.id}`,
    firstname,
    email,
    salt,
  });

  await db.query(
    `UPDATE orders SET payu_txn_id = $1 WHERE id = $2`,
    [txnid, orderId]
  );

  return {
    txnid,
    amount,
    productinfo: `Bazaario Order ${order.id}`,
    firstname,
    email,
    phone,
    surl,
    furl,
    key,
    hash,
    payu_base_url: getPayuBaseUrl(),
    demo_mode: !isConfiguredSecret(merchantKey),
  };
}

export async function verifyPayUPayment(body: Record<string, string>) {
  const merchantSalt = env.PAYU_MERCHANT_SALT;
  const salt = isConfiguredSecret(merchantSalt) ? merchantSalt : 'test_salt';

  const txnid = body.txnid;
  const status = body.status ?? 'failure';

  if (!txnid) throw new AppError(400, 'INVALID_CALLBACK', 'Missing txnid in callback');

  if (isConfiguredSecret(merchantSalt)) {
    const valid = verifyPayUResponseHash(body, salt);
    if (!valid) throw new AppError(400, 'INVALID_HASH', 'PayU hash verification failed');
  }

  const newStatus = status === 'success' ? 'paid' : 'failed';

  const result = await db.query(
    `UPDATE orders
     SET payment_status = $1, status = CASE WHEN $1 = 'paid' THEN 'confirmed' ELSE status END
     WHERE payu_txn_id = $2
     RETURNING id`,
    [newStatus, txnid]
  );

  if (!result.rowCount) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found for txnid');

  return { success: newStatus === 'paid', txnid, status: newStatus };
}
