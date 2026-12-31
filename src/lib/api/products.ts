import { apiFetch, apiFetchWithMeta, QueryParams } from './client';
import type { PaginationMeta, Product, ProductReview } from './types';

export interface ProductsQuery extends QueryParams {
  q?: string;
  category?: string;
  category_id?: string;
  shop_id?: string;
  brand?: string;
  min_price?: number;
  max_price?: number;
  min_rating?: number;
  in_stock?: boolean;
  has_delivery?: boolean;
  has_pickup?: boolean;
  cod?: boolean;
  verified_only?: boolean;
  open_now?: boolean;
  deals_only?: boolean;
  featured?: boolean;
  tag?: string;
  sort?: 'price_asc' | 'price_desc' | 'rating' | 'newest' | 'discount';
  lat?: number;
  lng?: number;
  city?: string;
  state?: string;
  radius_km?: number;
  page?: number;
  limit?: number;
}

export interface ProductFacets {
  total_products: number;
  categories: {
    id: string;
    name: string;
    slug: string;
    icon_name?: string;
    product_count: number;
  }[];
  brands: {
    name: string;
    count: number;
  }[];
  price_range: {
    min: number;
    max: number;
  };
}

export interface ProductsResponse {
  products: Product[];
  meta: PaginationMeta;
}

export async function getProducts(query: ProductsQuery = {}): Promise<ProductsResponse> {
  const { data, meta } = await apiFetchWithMeta<Product[]>('/products', { params: query });
  return {
    products: Array.isArray(data) ? data : [],
    meta,
  };
}

export async function getProductFacets(): Promise<ProductFacets> {
  return apiFetch<ProductFacets>('/products/facets');
}

export async function getTrendingProducts(
  category?: string,
  geo?: { lat?: number; lng?: number; city?: string; state?: string; radius_km?: number }
): Promise<Product[]> {
  const params: Record<string, string | number | undefined> = {};
  if (category && category !== 'all') params.category = category;
  if (geo) Object.assign(params, geo);
  const data = await apiFetch<Product[]>('/products/trending', {
    params: Object.keys(params).length ? params : undefined,
  });
  return Array.isArray(data) ? data : [];
}

export async function getDeals(params?: { category?: string; limit?: number; lat?: number; lng?: number; city?: string; state?: string; radius_km?: number }): Promise<Product[]> {
  const data = await apiFetch<Product[]>('/products/deals', {
    params: params as QueryParams,
  });
  return Array.isArray(data) ? data : [];
}

export async function getProduct(id: string): Promise<Product> {
  return apiFetch<Product>(`/products/${encodeURIComponent(id)}`);
}

export async function addProductReview(
  productId: string,
  input: { rating: number; title?: string; comment: string }
): Promise<ProductReview> {
  return apiFetch<ProductReview>(`/products/${productId}/reviews`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function createProduct(data: Partial<Product> & { category?: string }): Promise<Product> {
  return apiFetch<Product>('/products', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function uploadImage(file: File): Promise<{ url: string }> {
  const form = new FormData();
  form.append('file', file);
  return apiFetch<{ url: string }>('/products/images/upload', {
    method: 'POST',
    body: form,
  });
}

export async function updateProduct(id: string, data: Partial<Product>): Promise<Product> {
  return apiFetch<Product>(`/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteProduct(id: string): Promise<void> {
  await apiFetch(`/products/${id}`, { method: 'DELETE' });
}
