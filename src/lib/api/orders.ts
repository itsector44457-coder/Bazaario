import { apiFetch, apiFetchWithMeta, QueryParams } from './client';
import type { Order, OrderTracking, PaginationMeta, RazorpayOrder } from './types';

export interface PlaceOrderInput {
  payment_method: string;
  address_snapshot: Record<string, unknown>;
  coupon_code?: string;
  items?: { product_id: string; quantity: number }[];
}

export async function placeOrder(input: PlaceOrderInput): Promise<Order> {
  return apiFetch<Order>('/orders', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function getOrders(
  page = 1,
  status?: string
): Promise<{ orders: Order[]; meta: PaginationMeta }> {
  const { data, meta } = await apiFetchWithMeta<Order[]>('/orders', {
    params: { page, status } as QueryParams,
  });
  return { orders: Array.isArray(data) ? data : [], meta };
}

export async function getOrder(id: string): Promise<Order> {
  return apiFetch<Order>(`/orders/${id}`);
}

export async function cancelOrder(id: string): Promise<Order> {
  return apiFetch<Order>(`/orders/${id}/cancel`, { method: 'POST' });
}

export async function trackOrder(id: string): Promise<OrderTracking> {
  return apiFetch<OrderTracking>(`/orders/${id}/track`);
}

export async function createRazorpayOrder(orderId: string): Promise<RazorpayOrder> {
  return apiFetch<RazorpayOrder>('/payments/create-order', {
    method: 'POST',
    body: JSON.stringify({ order_id: orderId }),
  });
}

export async function verifyPayment(data: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<{ verified: boolean }> {
  return apiFetch('/payments/verify', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function confirmDemoPayment(orderId: string): Promise<Order> {
  return apiFetch<Order>('/payments/confirm-demo', {
    method: 'POST',
    body: JSON.stringify({ order_id: orderId }),
  });
}
