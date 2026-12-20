import { apiFetch, apiFetchWithMeta, QueryParams } from './client';
import type { PaginationMeta, Product } from './types';

export interface SearchQuery extends QueryParams {
  q?: string;
  category?: string;
  brand?: string;
  min_price?: number;
  max_price?: number;
  min_rating?: number;
  has_delivery?: boolean;
  has_pickup?: boolean;
  cod?: boolean;
  verified_only?: boolean;
  open_now?: boolean;
  in_stock?: boolean;
  deals_only?: boolean;
  sort?: 'relevance' | 'price_asc' | 'price_desc' | 'rating' | 'newest' | 'discount';
  page?: number;
  limit?: number;
}

export interface SearchResponse {
  results: Product[];
  meta: PaginationMeta;
}

export async function search(query: SearchQuery): Promise<SearchResponse> {
  const { data, meta } = await apiFetchWithMeta<Product[]>('/search', { params: query });
  return {
    results: Array.isArray(data) ? data : [],
    meta,
  };
}

export async function getSuggestions(q: string): Promise<string[]> {
  const data = await apiFetch<string[]>('/search/suggestions', { params: { q } });
  return Array.isArray(data) ? data : [];
}
