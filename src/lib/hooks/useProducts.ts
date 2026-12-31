'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as productsApi from '../api/products';
import type { ProductsQuery } from '../api/products';
import type { Product } from '../api/types';

export const productKeys = {
  all: ['products'] as const,
  facets: () => [...productKeys.all, 'facets'] as const,
  lists: () => [...productKeys.all, 'list'] as const,
  list: (q: ProductsQuery) => [...productKeys.lists(), q] as const,
  trending: (category?: string) => [...productKeys.all, 'trending', category ?? 'all'] as const,
  deals: (params?: { category?: string; limit?: number }) => [...productKeys.all, 'deals', params] as const,
  detail: (id: string) => [...productKeys.all, 'detail', id] as const,
};

export function useProductFacets() {
  return useQuery({
    queryKey: productKeys.facets(),
    queryFn: () => productsApi.getProductFacets(),
    staleTime: 2 * 60 * 1000,
  });
}

export function useProducts(query: ProductsQuery = {}) {
  return useQuery({
    queryKey: productKeys.list(query),
    queryFn: () => productsApi.getProducts(query),
    staleTime: 2 * 60 * 1000,
  });
}

export function useTrendingProducts(
  category?: string,
  geo?: { lat?: number; lng?: number; city?: string; state?: string; radius_km?: number }
) {
  return useQuery({
    queryKey: [...productKeys.trending(category), geo ?? {}] as const,
    queryFn: () => productsApi.getTrendingProducts(category, geo),
    staleTime: 5 * 60 * 1000,
  });
}

export function useDeals(params?: { category?: string; limit?: number; lat?: number; lng?: number; city?: string; state?: string; radius_km?: number }) {
  return useQuery({
    queryKey: productKeys.deals(params),
    queryFn: () => productsApi.getDeals(params),
    staleTime: 5 * 60 * 1000,
  });
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: productKeys.detail(id),
    queryFn: () => productsApi.getProduct(id),
    enabled: Boolean(id),
    staleTime: 2 * 60 * 1000,
  });
}

export function useAddProductReview(productId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { rating: number; title?: string; comment: string }) =>
      productsApi.addProductReview(productId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: productKeys.detail(productId) }),
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: productsApi.createProduct,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: productKeys.all });
      qc.invalidateQueries({ queryKey: ['seller', 'products'] });
    },
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Product> }) =>
      productsApi.updateProduct(id, data),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: productKeys.detail(id) });
      qc.invalidateQueries({ queryKey: productKeys.lists() });
      qc.invalidateQueries({ queryKey: ['seller', 'products'] });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: productsApi.deleteProduct,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: productKeys.all });
      qc.invalidateQueries({ queryKey: ['seller', 'products'] });
    },
  });
}
