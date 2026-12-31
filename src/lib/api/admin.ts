import { apiFetch, apiFetchWithMeta, QueryParams } from './client';
import type {
  AdminDashboard,
  AdminPayout,
  AdminShopDetail,
  Category,
  Order,
  PaginationMeta,
  Product,
  Shop,
  ShopVerificationDocument,
  SubscriptionPlan,
  User,
  AdminPaymentListItem,
  AdminPaymentsSummary,
  AdminPaymentDetailResponse
} from './types';

export async function getAdminDashboard(): Promise<AdminDashboard> {
  return apiFetch<AdminDashboard>('/admin/dashboard');
}

export async function getAdminShops(params?: {
  status?: string;
  q?: string;
  page?: number;
  limit?: number;
}): Promise<{ shops: Shop[]; meta: PaginationMeta }> {
  const { data, meta } = await apiFetchWithMeta<Shop[]>('/admin/shops', {
    params: params as QueryParams,
  });
  return { shops: Array.isArray(data) ? data : [], meta };
}

export async function getAdminShopDetail(shopId: string): Promise<AdminShopDetail> {
  return apiFetch<AdminShopDetail>(`/admin/shops/${shopId}`);
}

export interface AdminShopInput {
  name?: string;
  category_id?: string;
  category?: string;
  owner_id?: string;
  owner_email?: string;
  owner_name?: string;
  phone?: string;
  address?: string;
  city?: string;
  pincode?: string;
  lat?: number;
  lng?: number;
  photo_url?: string;
  description?: string;
  gstin?: string;
  pan_number?: string;
  aadhaar_number?: string;
  bank_account?: string;
  ifsc_code?: string;
  open_time?: string;
  close_time?: string;
  has_delivery?: boolean;
  has_pickup?: boolean;
}

/**
 * Super-admin creates a shop directly — no verification queue, every field
 * optional. The shop is approved (live) as soon as it is created.
 */
export async function createAdminShop(data: AdminShopInput): Promise<Shop> {
  return apiFetch<Shop>('/admin/shops', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

/**
 * Super-admin adds a product straight to a shop — no approval step.
 */
export async function createAdminShopProduct(
  shopId: string,
  data: Record<string, unknown>
): Promise<Product> {
  return apiFetch<Product>(`/admin/shops/${encodeURIComponent(shopId)}/products`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateAdminShopDocumentStatus(
  shopId: string,
  docId: string,
  status: 'approved' | 'rejected' | 'pending'
): Promise<ShopVerificationDocument> {
  return apiFetch<ShopVerificationDocument>(`/admin/shops/${shopId}/documents/${docId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function approveShop(shopId: string): Promise<void> {
  await apiFetch(`/admin/shops/${shopId}/approve`, { method: 'POST' });
}

export async function rejectShop(shopId: string): Promise<void> {
  await apiFetch(`/admin/shops/${shopId}/reject`, { method: 'POST' });
}

export async function suspendShop(shopId: string): Promise<void> {
  await apiFetch(`/admin/shops/${shopId}/suspend`, { method: 'POST' });
}

export async function getAdminUsers(params?: {
  role?: string;
  status?: 'active' | 'blocked';
  q?: string;
  page?: number;
  limit?: number;
}): Promise<{ users: User[]; meta: PaginationMeta }> {
  const { data, meta } = await apiFetchWithMeta<User[]>('/admin/users', {
    params: params as QueryParams,
  });
  return { users: Array.isArray(data) ? data : [], meta };
}

export async function toggleBanUser(userId: string): Promise<{ id: string; is_active: boolean }> {
  return apiFetch(`/admin/users/${userId}/ban`, { method: 'PATCH' });
}

export async function getUserDetail(userId: string): Promise<Record<string, unknown>> {
  return apiFetch(`/admin/users/${userId}`);
}

export async function deleteUser(userId: string): Promise<{ deleted: boolean }> {
  return apiFetch(`/admin/users/${userId}`, { method: 'DELETE' });
}

export async function getAdminPayments(params?: {
  from?: string;
  to?: string;
  status?: string;
  source?: string;
  q?: string;
  page?: number;
  limit?: number;
}): Promise<{
  payments: AdminPaymentListItem[];
  summary: AdminPaymentsSummary;
  meta: PaginationMeta;
}> {
  const { data, meta } = await apiFetchWithMeta<{
    payments: AdminPaymentListItem[];
    summary: AdminPaymentsSummary;
  }>('/admin/payments', { params: params as QueryParams });
  return {
    payments: Array.isArray(data?.payments) ? data.payments : [],
    summary: data?.summary ?? {
      total: 0,
      paid_count: 0,
      failed_count: 0,
      refunded_count: 0,
      collected: 0,
    },
    meta,
  };
}

export async function getAdminPaymentDetail(
  paymentId: string
): Promise<AdminPaymentDetailResponse> {
  return apiFetch<AdminPaymentDetailResponse>(`/admin/payments/${paymentId}`);
}

export async function convertUserToSeller(
  userId: string
): Promise<{ id: string; name: string; email: string; role: string }> {
  return apiFetch(`/admin/users/${userId}/convert-to-seller`, { method: 'POST' });
}

export async function requestShopDocument(
  shopId: string,
  docType: string,
  message?: string
): Promise<{ requested: boolean; doc_type: string; shop_id: string }> {
  return apiFetch(`/admin/shops/${shopId}/document-request`, {
    method: 'POST',
    body: JSON.stringify({ doc_type: docType, message }),
  });
}

export async function getFlaggedProducts(params?: {
  all?: boolean;
  page?: number;
}): Promise<{ products: Product[]; meta: PaginationMeta }> {
  const { data, meta } = await apiFetchWithMeta<Product[]>('/admin/products/flagged', {
    params: params as QueryParams,
  });
  return { products: Array.isArray(data) ? data : [], meta };
}

export async function moderateProduct(
  productId: string,
  action: 'approve' | 'remove' | 'flag'
): Promise<void> {
  await apiFetch(`/admin/products/${productId}/moderate`, {
    method: 'POST',
    body: JSON.stringify({ action }),
  });
}

export async function getAdminOrders(params?: {
  status?: string;
  q?: string;
  page?: number;
  limit?: number;
}): Promise<{ orders: Order[]; meta: PaginationMeta }> {
  const { data, meta } = await apiFetchWithMeta<Order[]>('/admin/orders', {
    params: params as QueryParams,
  });
  return { orders: Array.isArray(data) ? data : [], meta };
}

export async function updateAdminOrderStatus(orderId: string, status: string): Promise<Order> {
  return apiFetch<Order>(`/admin/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function getAdminCategories(): Promise<Category[]> {
  const data = await apiFetch<Category[]>('/admin/categories');
  return Array.isArray(data) ? data : [];
}

export async function createAdminCategory(data: {
  name: string;
  slug?: string;
  icon_name?: string;
  description?: string;
  sort_order?: number;
}): Promise<Category> {
  return apiFetch<Category>('/admin/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateAdminCategory(
  id: string,
  data: Partial<Pick<Category, 'name' | 'slug' | 'icon_name' | 'description' | 'sort_order' | 'is_active'>>
): Promise<Category> {
  return apiFetch<Category>(`/admin/categories/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteAdminCategory(id: string): Promise<void> {
  await apiFetch(`/admin/categories/${id}`, { method: 'DELETE' });
}

export async function getAdminPayouts(params?: {
  status?: string;
  q?: string;
  page?: number;
  limit?: number;
}): Promise<{ payouts: AdminPayout[]; meta: PaginationMeta }> {
  const { data, meta } = await apiFetchWithMeta<AdminPayout[]>('/admin/payouts', {
    params: params as QueryParams,
  });
  return { payouts: Array.isArray(data) ? data : [], meta };
}

export async function processAdminPayouts(): Promise<{ processed: boolean; processed_count: number }> {
  return apiFetch<{ processed: boolean; processed_count: number }>('/admin/payouts/process', {
    method: 'POST',
  });
}

export async function getAdminCommission(): Promise<
  { id: string; name: string; commission_rate: number; category_name?: string }[]
> {
  const data = await apiFetch<
    { id: string; name: string; commission_rate: number; category_name?: string }[]
  >('/admin/commission');
  return Array.isArray(data) ? data : [];
}

export async function updateAdminCommission(shopId: string, rate: number): Promise<void> {
  await apiFetch('/admin/commission', {
    method: 'PATCH',
    body: JSON.stringify({ shop_id: shopId, rate }),
  });
}

export interface UpdateShopLocationPayload {
  city?: string;
  pincode?: string | null;
  lat?: number | null;
  lng?: number | null;
}

export interface AdminShopLocationResult {
  shop_id: string;
  city: string | null;
  pincode: string | null;
  lat: number | null;
  lng: number | null;
  state: string;
}

export async function updateAdminShopLocation(
  shopId: string,
  payload: UpdateShopLocationPayload
): Promise<AdminShopLocationResult> {
  return apiFetch<AdminShopLocationResult>(`/admin/shops/${shopId}/location`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function adminGetSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  const data = await apiFetch<SubscriptionPlan[]>('/admin/subscription-plans');
  return Array.isArray(data) ? data : [];
}

export async function adminCreateSubscriptionPlan(data: {
  name: string;
  price: number;
  billing_cycle?: string;
  description?: string;
  is_active?: boolean;
}): Promise<SubscriptionPlan> {
  return apiFetch<SubscriptionPlan>('/admin/subscription-plans', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function adminUpdateSubscriptionPlan(
  id: string,
  data: Partial<Pick<SubscriptionPlan, 'name' | 'price' | 'description' | 'is_active'>>
): Promise<SubscriptionPlan> {
  return apiFetch<SubscriptionPlan>(`/admin/subscription-plans/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}
