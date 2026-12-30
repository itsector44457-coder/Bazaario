import crypto from 'crypto';
import Razorpay from 'razorpay';
import { db } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { env, isConfiguredSecret } from '../../config/env';
import { logger } from '../../config/logger';
import { timingSafeEqualHex } from '../../utils/cryptoSafe';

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

export async function verifyPayment(
  data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  },
  userId: string
) {
  if (!isConfiguredSecret(env.RAZORPAY_KEY_SECRET)) {
    throw new AppError(503, 'PAYMENT_NOT_CONFIGURED', 'Razorpay not configured');
  }

  const body = `${data.razorpay_order_id}|${data.razorpay_payment_id}`;
  const expectedSignature = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');

  if (!data.razorpay_signature || !timingSafeEqualHex(expectedSignature, data.razorpay_signature)) {
    throw new AppError(400, 'INVALID_SIGNATURE', 'Payment signature verification failed');
  }

  // Bind verification to the paying shopper and never resurrect an order that
  // is no longer pending (e.g. cancelled / timed out).
  const orderRes = await db.query(
    'SELECT id, shopper_id FROM orders WHERE razorpay_order_id = $1',
    [data.razorpay_order_id]
  );
  if (!orderRes.rowCount) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  const owned = orderRes.rows[0] as { id: string; shopper_id: string };
  if (owned.shopper_id !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'This payment does not belong to your account');
  }

  await db.query(
    `UPDATE orders SET payment_status = 'paid', status = 'confirmed'
     WHERE razorpay_order_id = $1 AND payment_status = 'pending'`,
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

  if (!signature || !timingSafeEqualHex(expectedSignature, signature)) {
    throw new AppError(400, 'INVALID_WEBHOOK_SIGNATURE', 'Webhook signature invalid');
  }

  const event = JSON.parse(rawBody.toString()) as {
    event: string;
    payload?: {
      payment?: { entity?: { order_id?: string; amount?: number; currency?: string } };
    };
  };

  if (event.event === 'payment.captured') {
    const entity = event.payload?.payment?.entity;
    const orderId = entity?.order_id;
    if (orderId) {
      // Defence in depth: the captured amount/currency must match the order
      // total recorded server-side before anything is marked paid.
      const orderRes = await db.query(
        'SELECT total FROM orders WHERE razorpay_order_id = $1',
        [orderId]
      );
      const order = orderRes.rows[0] as { total: number } | undefined;
      if (!order) {
        logger.warn('Razorpay webhook for unknown order', { razorpayOrderId: orderId });
        return;
      }
      const expectedPaise = Math.round(Number(order.total) * 100);
      if (typeof entity?.amount === 'number' && entity.amount !== expectedPaise) {
        logger.error('Razorpay webhook amount mismatch — ignoring event', {
          razorpayOrderId: orderId,
          expectedPaise,
          receivedPaise: entity.amount,
        });
        return;
      }
      if (entity?.currency && entity.currency !== 'INR') {
        logger.error('Razorpay webhook currency mismatch — ignoring event', {
          razorpayOrderId: orderId,
          currency: entity.currency,
        });
        return;
      }
      await db.query(
        `UPDATE orders SET payment_status = 'paid', status = 'confirmed'
         WHERE razorpay_order_id = $1 AND payment_status = 'pending'`,
        [orderId]
      );
    }
  }
}
