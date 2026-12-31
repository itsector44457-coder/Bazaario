import { apiFetch, QueryParams } from './client';
import type { Product } from './types';

export interface StartupPopupConfig {
  enabled: boolean;
  badge: string;
  title: string;
  message: string;
  image_url: string;
  cta_label: string;
  cta_url: string;
  frequency: 'once_per_session' | 'once_per_day' | 'always';
  delay_ms: number;
  updated_at?: string;
}

export interface DealsConfig {
  mode: 'auto' | 'curated';
  badge: string;
  title: string;
  subtitle: string;
  updated_at?: string;
}

export interface MarketplaceShowcaseConfig {
  mode: 'auto' | 'curated';
  badge: string;
  title_line_1: string;
  title_line_2: string;
  description: string;
  cta_label: string;
  cta_url: string;
  updated_at?: string;
}

export interface PublicStorefrontConfig {
  popup: StartupPopupConfig;
  deals_config: DealsConfig;
  showcase: MarketplaceShowcaseConfig;
}

export interface ShowcaseProductsResponse {
  showcase: MarketplaceShowcaseConfig;
  products: Product[];
}

export interface AdminCurationProduct {
  id: string;
  name: string;
  price: number;
  original_price?: number | null;
  stock_count: number;
  in_stock: boolean;
  images: string[];
  tag?: string | null;
  rating?: number;
  reviews_count?: number;
  is_deal: boolean;
  deal_priority: number;
  deal_expires_at?: string | null;
  is_showcase: boolean;
  showcase_priority: number;
  is_featured?: boolean;
  shop_name?: string;
  category_name?: string;
  category_slug?: string;
  discount_percentage?: number;
  created_at: string;
}

export interface AdminDealsResponse {
  config: DealsConfig;
  products: AdminCurationProduct[];
}

export interface AdminShowcaseResponse {
  config: MarketplaceShowcaseConfig;
  products: AdminCurationProduct[];
}

export interface UpdateProductCurationInput {
  is_deal?: boolean;
  deal_priority?: number;
  deal_expires_at?: string | null;
  is_showcase?: boolean;
  showcase_priority?: number;
  tag?: string | null;
  price?: number;
  original_price?: number | null;
}

// ── Public endpoints ──────────────────────────────────────────────────────────

export async function getPublicStorefront(): Promise<PublicStorefrontConfig> {
  return apiFetch<PublicStorefrontConfig>('/storefront');
}

export async function getStartupPopup(): Promise<StartupPopupConfig> {
  return apiFetch<StartupPopupConfig>('/storefront/popup');
}

export async function getShowcaseProducts(params?: {
  category?: string;
  limit?: number;
  lat?: number;
  lng?: number;
  city?: string;
  state?: string;
  radius_km?: number;
}): Promise<ShowcaseProductsResponse> {
  return apiFetch<ShowcaseProductsResponse>('/storefront/showcase', {
    params: params as QueryParams,
  });
}

// ── Admin endpoints ───────────────────────────────────────────────────────────

export async function getAdminPopup(): Promise<StartupPopupConfig> {
  return apiFetch<StartupPopupConfig>('/admin/storefront/popup');
}

export async function updateAdminPopup(
  data: Partial<StartupPopupConfig>
): Promise<StartupPopupConfig> {
  return apiFetch<StartupPopupConfig>('/admin/storefront/popup', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function uploadAdminStorefrontImage(file: File): Promise<{ url: string }> {
  const form = new FormData();
  form.append('file', file);
  return apiFetch<{ url: string }>('/admin/storefront/upload', {
    method: 'POST',
    body: form,
  });
}

export async function getAdminDealsCuration(): Promise<AdminDealsResponse> {
  return apiFetch<AdminDealsResponse>('/admin/storefront/deals');
}

export async function updateAdminDealsConfig(data: Partial<DealsConfig>): Promise<DealsConfig> {
  return apiFetch<DealsConfig>('/admin/storefront/deals/config', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function getAdminShowcaseCuration(): Promise<AdminShowcaseResponse> {
  return apiFetch<AdminShowcaseResponse>('/admin/storefront/showcase');
}

export async function updateAdminShowcaseConfig(
  data: Partial<MarketplaceShowcaseConfig>
): Promise<MarketplaceShowcaseConfig> {
  return apiFetch<MarketplaceShowcaseConfig>('/admin/storefront/showcase/config', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function updateAdminProductCuration(
  productId: string,
  data: UpdateProductCurationInput
): Promise<Partial<AdminCurationProduct>> {
  return apiFetch<Partial<AdminCurationProduct>>(`/admin/storefront/products/${productId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}
