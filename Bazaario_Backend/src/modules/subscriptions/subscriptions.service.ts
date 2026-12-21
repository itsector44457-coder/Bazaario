import crypto from 'crypto';
import { db } from '../../config/db';
import { env, isConfiguredSecret } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';
import { cacheGet, cacheSet, cacheDel } from '../../config/redis';
import { sendSubscriptionReceiptEmail } from '../../services/email.service';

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
    '', '', '', '', '', '', '', '', '', '', // udf1–udf10 (exactly 10 slots per PayU docs)
    params.salt,
  ].join('|');
  return crypto.createHash('sha512').update(hashString).digest('hex');
}

function verifyPayUResponseHash(body: Record<string, string>, salt: string): boolean {
  // Correct reverse hash formula from PayU docs:
  // sha512(salt|status|udf10|udf9|udf8|udf7|udf6|udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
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
  const merchantKey = env.PAYU_MERCHANT_KEY;
  const merchantSalt = env.PAYU_MERCHANT_SALT;

  const plan = await getActivePlan();
  const txnid = `BZ-SUB-${Date.now()}-${sellerId.slice(0, 6).toUpperCase()}`;
  const amount = Number(plan.price).toFixed(2);

  // Get seller info
  const userResult = await db.query(
    `SELECT name, email, phone FROM users WHERE id = $1`,
    [sellerId]
  );
  if (!userResult.rowCount) throw new AppError(404, 'USER_NOT_FOUND', 'Seller not found');
  const user = userResult.rows[0] as { name: string; email: string; phone: string };

  const firstname = (user.name ?? 'Seller').split(' ')[0].trim() || 'Seller';
  const email = user.email?.trim() ?? 'seller@bazaario.com';
  // PayU requires exactly 10-digit phone — strip country code and non-digits
  const rawPhone = (user.phone ?? '').replace(/\D/g, '');
  const phone = rawPhone.length > 10 ? rawPhone.slice(-10) : rawPhone || '9999999999';

  // Create pending subscription record
  await db.query(
    `INSERT INTO seller_subscriptions (seller_id, shop_id, plan_id, payu_txn_id, amount, status)
     VALUES ($1, $2, $3, $4, $5, 'pending')
     ON CONFLICT (payu_txn_id) DO NOTHING`,
    [sellerId, shopId ?? null, plan.id, txnid, amount]
  );

  // surl/furl must be a publicly accessible URL — PayU will POST to it after payment.
  // In production, API_BASE_URL must be set to the deployed backend domain (not localhost).
  // After callback, backend redirects the browser to the frontend success/failure page.
  const backendBase = env.API_BASE_URL.startsWith('http://localhost')
    ? (env.APP_URL ?? 'https://bazaario.online').replace(/\/$/, '')
    : env.API_BASE_URL.replace(/\/$/, '');

  const surl = `${backendBase}/api/v1/subscriptions/payu-callback`;
  const furl = `${backendBase}/api/v1/subscriptions/payu-callback`;

  const key = isConfiguredSecret(merchantKey) ? merchantKey : 'test_key';
  const salt = isConfiguredSecret(merchantSalt) ? merchantSalt : 'test_salt';

  // PayU productinfo must not contain special chars that break URL encoding
  const productinfo = String(plan.name).replace(/[&=#]/g, '').trim() || 'Bazaario Seller Plan';

  const hash = generatePayUHash({
    key,
    txnid,
    amount,
    productinfo,
    firstname,
    email,
    salt,
  });

  return {
    txnid,
    amount,
    productinfo,
    firstname,
    email,
    phone,
    surl,
    furl,
    key,
    hash,
    service_provider: 'payu_paisa',
    payu_base_url: getPayuBaseUrl(),
    demo_mode: !isConfiguredSecret(merchantKey),
  };
}

export async function verifyPayUCallback(body: Record<string, string>) {
  const merchantSalt = env.PAYU_MERCHANT_SALT;
  const salt = isConfiguredSecret(merchantSalt) ? merchantSalt : 'test_salt';

  const txnid = body.txnid;
  const status = body.status ?? 'failure';

  if (!txnid) throw new AppError(400, 'INVALID_CALLBACK', 'Missing txnid in callback');

  // Verify hash when salt is configured
  if (isConfiguredSecret(merchantSalt)) {
    const valid = verifyPayUResponseHash(body, salt);
    if (!valid) throw new AppError(400, 'INVALID_HASH', 'PayU hash verification failed');
  }

  const newStatus = status === 'success' ? 'paid' : 'failed';

  const result = await db.query(
    `UPDATE seller_subscriptions
     SET status = $1, payment_response = $2, updated_at = NOW()
     WHERE payu_txn_id = $3
     RETURNING id, seller_id, shop_id, amount`,
    [newStatus, JSON.stringify(body), txnid]
  );

  if (result.rowCount && newStatus === 'paid') {
    const sub = result.rows[0] as { id: string; shop_id: string | null; amount: number };

    // Fetch full subscription details for the receipt email
    const detailsResult = await db.query(
      `SELECT ss.amount, ss.created_at, u.name AS seller_name, u.email AS seller_email,
              s.name AS shop_name, sp.name AS plan_name, sp.description AS plan_description,
              sp.billing_cycle
       FROM seller_subscriptions ss
       JOIN users u ON u.id = ss.seller_id
       LEFT JOIN shops s ON s.id = ss.shop_id
       JOIN subscription_plans sp ON sp.id = ss.plan_id
       WHERE ss.id = $1`,
      [sub.id]
    );

    if (detailsResult.rowCount) {
      const d = detailsResult.rows[0] as Record<string, unknown>;
      const paidAt = new Date().toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Kolkata',
      });
      sendSubscriptionReceiptEmail({
        to: d.seller_email as string,
        sellerName: d.seller_name as string | null,
        shopName: d.shop_name as string | null,
        subscriptionId: sub.id,
        txnid,
        planName: d.plan_name as string,
        planDescription: d.plan_description as string | null,
        billingCycle: d.billing_cycle as string | null,
        amount: Number(sub.amount),
        paymentMethod: 'payu',
        paidAt,
        status: newStatus,
        action: 'new',
      });
    }

    if (sub.shop_id) {
      await db.query(
        `UPDATE shops SET subscription_active = true WHERE id = $1`,
        [sub.shop_id]
      );
    }
  }

  return { success: newStatus === 'paid', txnid, status: newStatus };
}

export async function handlePayUWebhook(body: Record<string, string>) {
  return verifyPayUCallback(body);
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
    subscription: { id: sub.id, txnid: sub.payu_txn_id, amount: sub.amount, created_at: sub.created_at },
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
