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

export async function createRazorpayOrder(orderId: string, userId: string) {
  const result = await db.query(
    'SELECT id, total, shopper_id FROM orders WHERE id = $1 AND shopper_id = $2',
    [orderId, userId]
  );
  if (!result.rowCount) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');

  const order = result.rows[0] as { id: string; total: number };

  // Razorpay minimum is ₹1 (100 paise)
  const amountPaise = Math.round(Number(order.total) * 100);
  if (amountPaise < 100) {
    throw new AppError(400, 'INVALID_AMOUNT', 'Order total must be at least ₹1 for online payment');
  }

  const razorpay = getRazorpay();

  if (!razorpay) {
    throw new AppError(503, 'PAYMENT_NOT_CONFIGURED', 'Razorpay is not configured for online payments');
  }

  const rzpOrder = await razorpay.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: order.id,
  });

  if (!rzpOrder?.id) {
    throw new AppError(502, 'RAZORPAY_ERROR', 'Could not create Razorpay order');
  }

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
