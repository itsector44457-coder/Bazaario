'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as storefrontApi from '../api/storefront';
import { useAuthStore } from '../store/authStore';
import { productKeys } from './useProducts';

export const storefrontKeys = {
  all: ['storefront'] as const,
  public: () => [...storefrontKeys.all, 'public'] as const,
  popup: () => [...storefrontKeys.all, 'popup'] as const,
  showcase: (params?: { category?: string; limit?: number }) =>
    [...storefrontKeys.all, 'showcase', params] as const,
  adminPopup: () => [...storefrontKeys.all, 'admin', 'popup'] as const,
  adminDeals: () => [...storefrontKeys.all, 'admin', 'deals'] as const,
  adminShowcase: () => [...storefrontKeys.all, 'admin', 'showcase'] as const,
};

// ── Public hooks ──────────────────────────────────────────────────────────────

export function usePublicStorefront() {
  return useQuery({
    queryKey: storefrontKeys.public(),
    queryFn: storefrontApi.getPublicStorefront,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
}

export function useStartupPopup() {
  return useQuery({
    queryKey: storefrontKeys.popup(),
    queryFn: storefrontApi.getStartupPopup,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });
}

export function useShowcaseProducts(params?: { category?: string; limit?: number; lat?: number; lng?: number; city?: string; state?: string; radius_km?: number }) {
  return useQuery({
    queryKey: storefrontKeys.showcase(params),
    queryFn: () => storefrontApi.getShowcaseProducts(params),
    staleTime: 60 * 1000,
  });
}

// ── Admin hooks ───────────────────────────────────────────────────────────────

export function useAdminPopup() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: storefrontKeys.adminPopup(),
    queryFn: storefrontApi.getAdminPopup,
    enabled: isAuthenticated,
    staleTime: 10 * 1000,
  });
}

export function useUpdateAdminPopup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: storefrontApi.updateAdminPopup,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: storefrontKeys.adminPopup() });
      qc.invalidateQueries({ queryKey: storefrontKeys.popup() });
      qc.invalidateQueries({ queryKey: storefrontKeys.public() });
    },
  });
}

export function useAdminDealsCuration() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: storefrontKeys.adminDeals(),
    queryFn: storefrontApi.getAdminDealsCuration,
    enabled: isAuthenticated,
    staleTime: 10 * 1000,
  });
}

export function useUpdateAdminDealsConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: storefrontApi.updateAdminDealsConfig,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: storefrontKeys.adminDeals() });
      qc.invalidateQueries({ queryKey: storefrontKeys.public() });
      qc.invalidateQueries({ queryKey: productKeys.all });
    },
  });
}

export function useAdminShowcaseCuration() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: storefrontKeys.adminShowcase(),
    queryFn: storefrontApi.getAdminShowcaseCuration,
    enabled: isAuthenticated,
    staleTime: 10 * 1000,
  });
}

export function useUpdateAdminShowcaseConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: storefrontApi.updateAdminShowcaseConfig,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: storefrontKeys.adminShowcase() });
      qc.invalidateQueries({ queryKey: storefrontKeys.public() });
      qc.invalidateQueries({ queryKey: storefrontKeys.all });
    },
  });
}

export function useUpdateAdminProductCuration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      productId,
      data,
    }: {
      productId: string;
      data: storefrontApi.UpdateProductCurationInput;
    }) => storefrontApi.updateAdminProductCuration(productId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: storefrontKeys.adminDeals() });
      qc.invalidateQueries({ queryKey: storefrontKeys.adminShowcase() });
      qc.invalidateQueries({ queryKey: storefrontKeys.all });
      qc.invalidateQueries({ queryKey: productKeys.all });
    },
  });
}
