import { apiFetch, apiFetchWithMeta, QueryParams } from './client';
import type { PaginationMeta, RentalCartItem, RentalItem, RentalOrder } from './types';

export async function getRentals(params?: { page?: number; limit?: number }): Promise<{
  rentals: RentalItem[];
  meta: PaginationMeta;
}> {
  const { data, meta } = await apiFetchWithMeta<RentalItem[]>('/rental', {
    params: params as QueryParams,
  });
  return { rentals: Array.isArray(data) ? data : [], meta };
}

export async function getRental(id: string): Promise<RentalItem> {
  return apiFetch<RentalItem>(`/rental/${encodeURIComponent(id)}`);
}

export async function getRentalCart(): Promise<RentalCartItem[]> {
  const data = await apiFetch<RentalCartItem[]>('/rental/cart');
  return Array.isArray(data) ? data : [];
}

export async function addToRentalCart(input: {
  rental_item_id: string;
  days: number;
  quantity: number;
}): Promise<RentalCartItem> {
  return apiFetch<RentalCartItem>('/rental/cart', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function removeRentalCartItem(id: string): Promise<void> {
  await apiFetch(`/rental/cart/${id}`, { method: 'DELETE' });
}

export async function getRentalOrders(): Promise<RentalOrder[]> {
  const data = await apiFetch<RentalOrder[]>('/rental/orders');
  return Array.isArray(data) ? data : [];
}

export async function placeRentalOrder(input?: {
  rental_item_id?: string;
  days?: number;
}): Promise<RentalOrder> {
  return apiFetch<RentalOrder>('/rental/orders', {
    method: 'POST',
    body: JSON.stringify(input ?? {}),
  });
}
