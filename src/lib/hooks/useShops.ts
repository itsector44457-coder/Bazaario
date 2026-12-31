'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as shopsApi from '../api/shops';

export function useShops(params?: { city?: string; category_id?: string; q?: string; state?: string; lat?: number; lng?: number; radius_km?: number; limit?: number }) {
  return useQuery({
    queryKey: ['shops', params],
    queryFn: () => shopsApi.getShops(params),
    staleTime: 5 * 60 * 1000,
  });
}

export function useShop(id: string) {
  return useQuery({
    queryKey: ['shops', 'detail', id],
    queryFn: () => shopsApi.getShop(id),
    enabled: Boolean(id),
    staleTime: 5 * 60 * 1000,
  });
}

export function useShopProducts(
  shopId: string,
  params?: { page?: number; category?: string; q?: string; sort?: string }
) {
  return useQuery({
    queryKey: ['shops', 'products', shopId, params],
    queryFn: () => shopsApi.getShopProducts(shopId, params),
    enabled: Boolean(shopId),
  });
}

export function useShopReviews(shopId: string, page = 1) {
  return useQuery({
    queryKey: ['shops', 'reviews', shopId, page],
    queryFn: () => shopsApi.getShopReviews(shopId, page),
    enabled: Boolean(shopId),
  });
}

export function useCreateShop() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: shopsApi.createShop,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shops'] }),
  });
}

export function useShopStates() {
  return useQuery({
    queryKey: ['shops', 'states'],
    queryFn: () => shopsApi.getShopStates(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useStateCities(state: string | null) {
  return useQuery({
    queryKey: ['shops', 'state-cities', state],
    queryFn: () => shopsApi.getStateCities(state as string),
    enabled: !!state,
    staleTime: 10 * 60 * 1000,
  });
}
