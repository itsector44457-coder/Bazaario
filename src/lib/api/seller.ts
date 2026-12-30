import { apiFetch, apiFetchWithMeta, QueryParams } from './client';
import type {
  Category,
  Order,
  PaginationMeta,
  SellerDashboard,
  SellerEarningsResponse,
  SellerProductsResponse,
  Shop,
} from './types';
import type { SellerApplicationDocumentType } from './auth';

export async function getSellerDashboard(): Promise<SellerDashboard> {
  return apiFetch<SellerDashboard>('/seller/dashboard');
}

export async function getSellerProducts(params?: {
  status?: string;
  q?: string;
  category?: string;
  sort?: string;
  page?: number;
  limit?: number;
}): Promise<SellerProductsResponse> {
  const { data, meta } = await apiFetchWithMeta<{
    products: SellerProductsResponse['products'];
    counts: SellerProductsResponse['counts'];
  }>('/seller/products', { params: params as QueryParams });
  return {
    products: data?.products ?? [],
    counts: data?.counts ?? {
      all: 0,
      active: 0,
      draft: 0,
      out_of_stock: 0,
      low_stock: 0,
      under_review: 0,
    },
    meta,
  };
}

export async function bulkUpdateSellerStock(
  productIds: string[],
  stockCount: number
): Promise<{ updated_count: number }> {
  return apiFetch('/seller/products/bulk-stock', {
    method: 'PATCH',
    body: JSON.stringify({ product_ids: productIds, stock_count: stockCount }),
  });
}

export async function getSellerOrders(params?: {
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{ orders: Order[]; meta: PaginationMeta }> {
  const { data, meta } = await apiFetchWithMeta<Order[]>('/seller/orders', {
    params: params as QueryParams,
  });
  return { orders: Array.isArray(data) ? data : [], meta };
}

export async function updateSellerOrderStatus(orderId: string, status: string): Promise<Order> {
  return apiFetch<Order>(`/seller/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function getSellerEarnings(): Promise<SellerEarningsResponse> {
  return apiFetch<SellerEarningsResponse>('/seller/earnings');
}

export async function requestSellerPayout(): Promise<unknown> {
  return apiFetch('/seller/payouts/request', { method: 'POST' });
}

export async function getSellerSettings(): Promise<Shop> {
  return apiFetch<Shop>('/seller/settings');
}

export async function updateSellerSettings(data: Partial<Shop>): Promise<Shop> {
  return apiFetch<Shop>('/seller/settings', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function uploadVerification(
  docType: SellerApplicationDocumentType,
  file: File
): Promise<unknown> {
  const form = new FormData();
  form.append('doc_type', docType);
  form.append('file', file);
  return apiFetch('/seller/verification/upload', {
    method: 'POST',
    body: form,
  });
}

export interface SellerVerificationDocument {
  doc_type: string;
  status: string;
  created_at: string;
}

export async function getVerificationDocuments(): Promise<SellerVerificationDocument[]> {
  const data = await apiFetch<SellerVerificationDocument[]>('/seller/verification/documents');
  return Array.isArray(data) ? data : [];
}

// ─── Seller-owned subcategories ────────────────────────────────────────────────

export async function getSellerCategories(): Promise<{
  platform: Category[];
  subcategories: Category[];
}> {
  const data = await apiFetch<{ platform: Category[]; subcategories: Category[] }>('/seller/categories');
  return {
    platform: Array.isArray(data?.platform) ? data.platform : [],
    subcategories: Array.isArray(data?.subcategories) ? data.subcategories : [],
  };
}

export async function createSellerSubcategory(input: {
  parent_id: string;
  name: string;
  icon_name?: string;
  description?: string;
}): Promise<Category> {
  return apiFetch<Category>('/seller/categories', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function deleteSellerSubcategory(id: string): Promise<void> {
  await apiFetch(`/seller/categories/${id}`, { method: 'DELETE' });
}
