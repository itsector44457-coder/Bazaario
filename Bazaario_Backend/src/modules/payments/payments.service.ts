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
  const razorpay = getRazorpay();

  if (!razorpay) {
    // Sandbox/Dev fallback when live Razorpay credentials aren't configured
    const demoOrderId = `order_dev_${crypto.randomBytes(6).toString('hex')}`;
    await db.query('UPDATE orders SET razorpay_order_id = $1 WHERE id = $2', [demoOrderId, orderId]);
    return {
      razorpay_order_id: demoOrderId,
      amount: Math.round(Number(order.total) * 100),
      currency: 'INR',
      key: 'rzp_test_sandbox',
      demo_mode: true,
    };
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
    demo_mode: false,
  };
}

export async function verifyPayment(data: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}) {
  if (data.razorpay_order_id.startsWith('order_dev_') && !isConfiguredSecret(env.RAZORPAY_KEY_SECRET)) {
    await db.query(
      `UPDATE orders SET payment_status = 'paid', status = 'confirmed'
       WHERE razorpay_order_id = $1`,
      [data.razorpay_order_id]
    );
    return { verified: true, demo_mode: true };
  }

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

export async function confirmDemoPayment(orderId: string, userId: string) {
  const res = await db.query(
    `UPDATE orders
     SET payment_status = CASE WHEN payment_method = 'cod' THEN 'pending'::payment_status ELSE 'paid'::payment_status END,
         status = 'confirmed'
     WHERE id = $1 AND shopper_id = $2
     RETURNING *`,
    [orderId, userId]
  );
  if (!res.rowCount) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  return res.rows[0];
}

export async function handleWebhook(rawBody: Buffer, signature: string): Promise<void> {
  if (!isConfiguredSecret(env.RAZORPAY_WEBHOOK_SECRET)) return;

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
