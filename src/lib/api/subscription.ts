import { apiFetch } from './client';
import type { SubscriptionPlan, SubscriptionStatus, RazorpaySubscriptionOrder } from './types';

export async function getSubscriptionPlan(): Promise<SubscriptionPlan> {
  return apiFetch<SubscriptionPlan>('/subscriptions/plan');
}

export async function createSubscriptionOrder(shopId?: string): Promise<RazorpaySubscriptionOrder> {
  return apiFetch<RazorpaySubscriptionOrder>('/subscriptions/create-order', {
    method: 'POST',
    body: JSON.stringify({ shop_id: shopId }),
  });
}

export async function verifySubscriptionPayment(data: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<{ success: boolean; subscription_id: string }> {
  return apiFetch('/subscriptions/verify-payment', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getSubscriptionStatus(): Promise<SubscriptionStatus> {
  return apiFetch<SubscriptionStatus>('/subscriptions/status');
}
