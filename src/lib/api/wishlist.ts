import { apiFetch } from './client';
import type { Product } from './types';

export async function getWishlist(): Promise<Product[]> {
  const data = await apiFetch<Product[]>('/wishlist');
  return Array.isArray(data) ? data : [];
}

export async function toggleWishlist(productId: string): Promise<{ wishlisted: boolean; product_id: string }> {
  return apiFetch(`/wishlist/${productId}`, { method: 'POST' });
}

export async function removeWishlist(productId: string): Promise<void> {
  await apiFetch(`/wishlist/${productId}`, { method: 'DELETE' });
}
