import { apiFetch } from './client';
import type { SubscriptionPlan, SubscriptionStatus, PayUOrderResponse } from './types';

export async function getSubscriptionPlan(): Promise<SubscriptionPlan> {
  return apiFetch<SubscriptionPlan>('/subscriptions/plan');
}

export async function createSubscriptionOrder(shopId?: string): Promise<PayUOrderResponse> {
  return apiFetch<PayUOrderResponse>('/subscriptions/create-order', {
    method: 'POST',
    body: JSON.stringify({ shop_id: shopId }),
  });
}

export async function getSubscriptionStatus(): Promise<SubscriptionStatus> {
  return apiFetch<SubscriptionStatus>('/subscriptions/status');
}
