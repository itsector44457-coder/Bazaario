import crypto from 'crypto';
import Razorpay from 'razorpay';
import { db } from '../../config/db';
import { env, isConfiguredSecret } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';
import { cacheGet, cacheSet, cacheDel } from '../../config/redis';
import { timingSafeEqualHex } from '../../utils/cryptoSafe';

function getRazorpay(): Razorpay {
  if (!isConfiguredSecret(env.RAZORPAY_KEY_ID) || !isConfiguredSecret(env.RAZORPAY_KEY_SECRET)) {
    throw new AppError(503, 'PAYMENT_NOT_CONFIGURED', 'Razorpay is not configured');
  }
  return new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET });
}

export async function getActivePlan() {
  const cached = await cacheGet('subscription:active_plan');
  if (cached) return cached as Record<string, unknown>;
  const result = await db.query(
    `SELECT * FROM subscription_plans WHERE is_active = true ORDER BY created_at DESC LIMIT 1`
  );
  if (!result.rowCount) throw new AppError(404, 'NO_ACTIVE_PLAN', 'No active subscription plan found');
  await cacheSet('subscription:active_plan', result.rows[0], 300);
  return result.rows[0] as Record<string, unknown>;
}

export async function createSubscriptionOrder(sellerId: string, shopId?: string) {
  const plan = await getActivePlan();
  const planPrice = Number(plan.price);
  if (!Number.isFinite(planPrice) || planPrice <= 0) {
    throw new AppError(400, 'INVALID_PLAN_PRICE', 'Subscription plan price must be greater than 0');
  }
  const amount = Math.round(planPrice * 100); // paise

  // Idempotency — reuse a pending order only when it was created for the exact
  // same plan, amount, and shop. Razorpay fixes the payable amount to the
  // order_id, so reusing an older order after a price change (for example,
  // ₹500 → ₹250) makes the checkout popup show the old amount.
  const existingResult = await db.query(
    `SELECT id, razorpay_order_id, plan_id, shop_id, amount FROM seller_subscriptions
     WHERE seller_id = $1 AND status = 'pending'
     ORDER BY created_at DESC LIMIT 1`,
    [sellerId]
  );
  const existing = existingResult.rows[0] as
    | {
        id: string;
        razorpay_order_id: string | null;
        plan_id: string | null;
        shop_id: string | null;
        amount: string | number | null;
      }
    | undefined;

  const existingAmount =
    existing?.amount === null || existing?.amount === undefined
      ? null
      : Math.round(Number(existing.amount) * 100);
  const matchesCurrentPlan =
    Boolean(existing?.razorpay_order_id) &&
    existing?.plan_id === String(plan.id) &&
    existingAmount === amount &&
    (!shopId || !existing?.shop_id || existing.shop_id === shopId);

  let canReuseExistingOrder = matchesCurrentPlan;
  if (canReuseExistingOrder && existing?.razorpay_order_id) {
    try {
      const razorpayOrder = (await getRazorpay().orders.fetch(existing.razorpay_order_id)) as {
        amount?: number | string;
        currency?: string;
        status?: string;
      };
      canReuseExistingOrder =
        Math.round(Number(razorpayOrder.amount)) === amount &&
        razorpayOrder.currency === 'INR' &&
        razorpayOrder.status !== 'paid';
    } catch {
      // If Razorpay cannot confirm the old order, create a fresh order below
      // instead of risking a popup with a stale amount.
      canReuseExistingOrder = false;
    }
  }

  let rzpOrderId: string;
  let subscriptionId: string;

  if (canReuseExistingOrder && existing?.razorpay_order_id) {
    rzpOrderId = existing.razorpay_order_id;
    subscriptionId = existing.id;
  } else {
    if (existing?.id) {
      // Supersede the stale pending subscription so it is never reused again.
      await db.query(
        `UPDATE seller_subscriptions
         SET status = 'failed', updated_at = NOW()
         WHERE id = $1 AND status = 'pending'`,
        [existing.id]
      );
    }
    const rzp = getRazorpay();
    const rzpOrder = await rzp.orders.create({
      amount,
      currency: 'INR',
      receipt: `sub_${sellerId.slice(0, 10)}_${Date.now()}`,
      notes: {
        plan_name: String(plan.name),
        seller_id: sellerId,
      },
    });
    rzpOrderId = rzpOrder.id;

    const inserted = await db.query(
      `INSERT INTO seller_subscriptions
         (seller_id, shop_id, plan_id, razorpay_order_id, amount, status)
       VALUES ($1, $2, $3, $4, $5, 'pending')
       RETURNING id`,
      [sellerId, shopId ?? null, plan.id, rzpOrderId, Number(plan.price)]
    );
    subscriptionId = inserted.rows[0].id as string;
  }

  return {
    razorpay_order_id: rzpOrderId,
    amount,
    currency: 'INR',
    key: env.RAZORPAY_KEY_ID,
    plan_name: String(plan.name),
    subscription_id: subscriptionId,
  };
}

export async function verifySubscriptionPayment(data: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}) {
  if (!isConfiguredSecret(env.RAZORPAY_KEY_SECRET)) {
    throw new AppError(503, 'PAYMENT_NOT_CONFIGURED', 'Razorpay not configured');
  }

  // Signature verification
  const body = `${data.razorpay_order_id}|${data.razorpay_payment_id}`;
  const expectedSig = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');

  if (!data.razorpay_signature || !timingSafeEqualHex(expectedSig, data.razorpay_signature)) {
    throw new AppError(400, 'INVALID_SIGNATURE', 'Payment signature verification failed');
  }

  // Update subscription to paid (pending guard makes replays idempotent)
  const result = await db.query(
    `UPDATE seller_subscriptions
     SET status = 'paid',
         razorpay_payment_id = $1,
         razorpay_signature = $2,
         updated_at = NOW()
     WHERE razorpay_order_id = $3 AND status = 'pending'
     RETURNING id, seller_id, shop_id`,
    [data.razorpay_payment_id, data.razorpay_signature, data.razorpay_order_id]
  );

  if (!result.rowCount) {
    // Already processed (e.g. webhook won the race) — succeed idempotently;
    // only a truly unknown Razorpay order is a 404.
    const existing = await db.query(
      'SELECT id FROM seller_subscriptions WHERE razorpay_order_id = $1',
      [data.razorpay_order_id]
    );
    if (!existing.rowCount) {
      throw new AppError(404, 'SUBSCRIPTION_NOT_FOUND', 'Subscription order not found');
    }
    return { success: true, subscription_id: existing.rows[0].id as string };
  }

  const sub = result.rows[0] as { id: string; seller_id: string; shop_id: string | null };

  // Activate shop subscription
  if (sub.shop_id) {
    await db.query(`UPDATE shops SET subscription_active = true WHERE id = $1`, [sub.shop_id]);
  }

  return { success: true, subscription_id: sub.id };
}

export async function handleRazorpayWebhook(rawBody: Buffer, signature: string): Promise<void> {
  // Fail loudly (503) when unconfigured instead of silently dropping events —
  // Razorpay will retry delivery once the secret is configured.
  if (!isConfiguredSecret(env.RAZORPAY_WEBHOOK_SECRET)) {
    throw new AppError(503, 'PAYMENT_NOT_CONFIGURED', 'Razorpay webhook secret is not configured');
  }

  const expectedSig = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  if (!signature || !timingSafeEqualHex(expectedSig, signature)) {
    throw new AppError(400, 'INVALID_WEBHOOK_SIGNATURE', 'Webhook signature invalid');
  }

  const event = JSON.parse(rawBody.toString()) as {
    event: string;
    payload?: { payment?: { entity?: { order_id?: string; id?: string } } };
  };

  if (event.event === 'payment.captured') {
    const rzpOrderId = event.payload?.payment?.entity?.order_id;
    const rzpPaymentId = event.payload?.payment?.entity?.id;
    if (rzpOrderId) {
      const result = await db.query(
        `UPDATE seller_subscriptions
         SET status = 'paid', razorpay_payment_id = $1, updated_at = NOW()
         WHERE razorpay_order_id = $2 AND status = 'pending'
         RETURNING shop_id`,
        [rzpPaymentId ?? null, rzpOrderId]
      );
      if (result.rowCount) {
        const shopId = (result.rows[0] as { shop_id: string | null }).shop_id;
        if (shopId) {
          await db.query(`UPDATE shops SET subscription_active = true WHERE id = $1`, [shopId]);
        }
      }
    }
  }
}

export async function getSubscriptionStatus(sellerId: string) {
  const result = await db.query(
    `SELECT ss.*, sp.name as plan_name, sp.price as plan_price, sp.billing_cycle
     FROM seller_subscriptions ss
     JOIN subscription_plans sp ON sp.id = ss.plan_id
     WHERE ss.seller_id = $1 AND ss.status = 'paid'
     ORDER BY ss.created_at DESC LIMIT 1`,
    [sellerId]
  );
  if (!result.rowCount) return { is_active: false };
  const sub = result.rows[0] as Record<string, unknown>;
  return {
    is_active: true,
    plan: { name: sub.plan_name, price: sub.plan_price, billing_cycle: sub.billing_cycle },
    subscription: { id: sub.id, amount: sub.amount, created_at: sub.created_at },
  };
}

export async function adminGetPlans() {
  const result = await db.query(`SELECT * FROM subscription_plans ORDER BY created_at DESC`);
  return result.rows;
}

export async function adminCreatePlan(data: {
  name: string;
  price: number;
  billing_cycle?: string;
  description?: string;
  is_active?: boolean;
}) {
  if (!data.price || data.price <= 0) throw new AppError(400, 'INVALID_PRICE', 'Price must be greater than 0');
  const result = await db.query(
    `INSERT INTO subscription_plans (name, price, billing_cycle, description, is_active)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [data.name, data.price, data.billing_cycle ?? 'one_time', data.description ?? null, data.is_active ?? true]
  );
  await cacheDel('subscription:active_plan');
  return result.rows[0];
}

export async function adminUpdatePlan(planId: string, data: {
  name?: string;
  price?: number;
  description?: string;
  is_active?: boolean;
}) {
  if (data.price !== undefined && data.price <= 0) {
    throw new AppError(400, 'INVALID_PRICE', 'Price must be greater than 0');
  }
  const result = await db.query(
    `UPDATE subscription_plans
     SET name = COALESCE($1, name),
         price = COALESCE($2, price),
         description = COALESCE($3, description),
         is_active = COALESCE($4, is_active),
         updated_at = NOW()
     WHERE id = $5
     RETURNING *`,
    [data.name ?? null, data.price ?? null, data.description ?? null, data.is_active ?? null, planId]
  );
  if (!result.rowCount) throw new AppError(404, 'PLAN_NOT_FOUND', 'Subscription plan not found');
  await cacheDel('subscription:active_plan');
  return result.rows[0];
}
