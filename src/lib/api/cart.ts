import { apiFetch } from './client';
import type { CartItem } from './types';

export async function getCart(): Promise<CartItem[]> {
  const data = await apiFetch<CartItem[]>('/cart');
  return Array.isArray(data) ? data : [];
}

export async function addToCart(productId: string, quantity = 1): Promise<CartItem> {
  return apiFetch<CartItem>('/cart/items', {
    method: 'POST',
    body: JSON.stringify({ product_id: productId, quantity }),
  });
}

export async function updateCartItem(productId: string, quantity: number): Promise<CartItem> {
  return apiFetch<CartItem>(`/cart/items/${productId}`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  });
}

export async function removeCartItem(productId: string): Promise<void> {
  await apiFetch(`/cart/items/${productId}`, { method: 'DELETE' });
}

export async function clearCart(): Promise<void> {
  await apiFetch('/cart', { method: 'DELETE' });
}

export async function validateCoupon(
  code: string,
  subtotal: number
): Promise<{ valid: boolean; code: string; title: string; discount_amount: number }> {
  return apiFetch('/cart/validate-coupon', {
    method: 'POST',
    body: JSON.stringify({ code, subtotal }),
  });
}
