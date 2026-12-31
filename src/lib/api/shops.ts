import { apiFetch, apiFetchWithMeta, QueryParams } from './client';
import type { Shop, Product, ProductReview, PaginationMeta } from './types';

export async function getShops(params?: {
  city?: string;
  category_id?: string;
  q?: string;
  state?: string;
  lat?: number;
  lng?: number;
  radius_km?: number;
  page?: number;
  limit?: number;
}): Promise<{ shops: Shop[]; meta: PaginationMeta }> {
  const { data, meta } = await apiFetchWithMeta<Shop[]>('/shops', {
    params: params as QueryParams,
  });
  return { shops: Array.isArray(data) ? data : [], meta };
}

export async function getShop(id: string): Promise<Shop> {
  return apiFetch<Shop>(`/shops/${encodeURIComponent(id)}`);
}

export async function getShopProducts(
  shopId: string,
  params?: { page?: number; category?: string; q?: string; sort?: string; limit?: number }
): Promise<{ products: Product[]; meta: PaginationMeta }> {
  const { data, meta } = await apiFetchWithMeta<Product[]>(`/shops/${shopId}/products`, {
    params: params as QueryParams,
  });
  return { products: Array.isArray(data) ? data : [], meta };
}

export async function getShopReviews(
  shopId: string,
  page = 1
): Promise<{ reviews: ProductReview[]; meta: PaginationMeta }> {
  const { data, meta } = await apiFetchWithMeta<ProductReview[]>(`/shops/${shopId}/reviews`, {
    params: { page },
  });
  return { reviews: Array.isArray(data) ? data : [], meta };
}

export async function createShop(data: Record<string, unknown>): Promise<Shop> {
  return apiFetch<Shop>('/shops', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateShop(id: string, data: Partial<Shop>): Promise<Shop> {
  return apiFetch<Shop>(`/shops/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export interface ShopStateCount {
  state: string;
  shops_count: number;
}

export async function getShopStates(): Promise<ShopStateCount[]> {
  const data = await apiFetch<ShopStateCount[]>('/shops/states');
  return Array.isArray(data) ? data : [];
}

export async function getStateCities(state: string): Promise<string[]> {
  const data = await apiFetch<{ state: string; cities: string[] }>(
    `/shops/states/${encodeURIComponent(state)}/cities`
  );
  return Array.isArray(data?.cities) ? data.cities : [];
}
