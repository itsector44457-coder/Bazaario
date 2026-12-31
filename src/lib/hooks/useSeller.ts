'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as sellerApi from '../api/seller';
import { useAuthStore } from '../store/authStore';
import type { Shop } from '../api/types';

export function useSellerDashboard() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['seller', 'dashboard'],
    queryFn: sellerApi.getSellerDashboard,
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}

export function useSellerProducts(params?: {
  status?: string;
  q?: string;
  category?: string;
  sort?: string;
  page?: number;
  limit?: number;
}) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['seller', 'products', params],
    queryFn: () => sellerApi.getSellerProducts(params),
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}

export function useBulkUpdateSellerStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productIds, stockCount }: { productIds: string[]; stockCount: number }) =>
      sellerApi.bulkUpdateSellerStock(productIds, stockCount),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['seller', 'products'] }),
  });
}

export function useSellerOrders(params?: { status?: string; page?: number; limit?: number }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['seller', 'orders', params],
    queryFn: () => sellerApi.getSellerOrders(params),
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}

export function useUpdateSellerOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: string }) =>
      sellerApi.updateSellerOrderStatus(orderId, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['seller', 'orders'] });
      qc.invalidateQueries({ queryKey: ['seller', 'dashboard'] });
    },
  });
}

export function useSellerEarnings() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['seller', 'earnings'],
    queryFn: sellerApi.getSellerEarnings,
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  });
}

export function useRequestSellerPayout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: sellerApi.requestSellerPayout,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['seller', 'earnings'] }),
  });
}

export function useSellerSettings() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['seller', 'settings'],
    queryFn: sellerApi.getSellerSettings,
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
    // Poll shop status so the verification page auto-detects approval/rejection
    refetchInterval: 30_000,
  });
}

export function useVerificationDocuments() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['seller', 'verification-documents'],
    queryFn: sellerApi.getVerificationDocuments,
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
    refetchInterval: 30_000,
  });
}

export function useUpdateSellerSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Shop>) => sellerApi.updateSellerSettings(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['seller', 'settings'] });
      qc.invalidateQueries({ queryKey: ['shops'] });
    },
  });
}
export function useSellerCategories() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['seller', 'categories'],
    queryFn: sellerApi.getSellerCategories,
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  });
}
export function useCreateSellerSubcategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: sellerApi.createSellerSubcategory,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['seller', 'categories'] });
      qc.invalidateQueries({ queryKey: ['categories'] });
      qc.invalidateQueries({ queryKey: ['admin', 'categories'] });
    },
  });
}
export function useDeleteSellerSubcategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: sellerApi.deleteSellerSubcategory,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['seller', 'categories'] });
      qc.invalidateQueries({ queryKey: ['admin', 'categories'] });
    },
  });
}
