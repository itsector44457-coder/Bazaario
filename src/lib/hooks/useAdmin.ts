'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as adminApi from '../api/admin';
import * as adminEmailApi from '../api/adminEmail';
import { useAuthStore } from '../store/authStore';
import type { Category, SubscriptionPlan } from '../api/types';
import type { UpdateShopLocationPayload } from '../api/admin';

export function useAdminDashboard() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: adminApi.getAdminDashboard,
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}

export function useAdminShops(params?: { status?: string; q?: string; page?: number; limit?: number }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'shops', params],
    queryFn: () => adminApi.getAdminShops(params),
    enabled: isAuthenticated,
    staleTime: params?.status === 'pending' ? 0 : 30 * 1000,
    refetchOnWindowFocus: true,
    refetchInterval: params?.status === 'pending' ? 15000 : false,
  });
}

export function useAdminShopDetail(shopId?: string) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'shop-detail', shopId],
    queryFn: () => adminApi.getAdminShopDetail(shopId!),
    enabled: isAuthenticated && Boolean(shopId),
    staleTime: 10 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useCreateAdminShop() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminApi.createAdminShop,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'shops'] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      qc.invalidateQueries({ queryKey: ['shops'] });
    },
  });
}

export function useCreateAdminShopProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ shopId, data }: { shopId: string; data: Record<string, unknown> }) =>
      adminApi.createAdminShopProduct(shopId, data),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['admin', 'shops'] });
      qc.invalidateQueries({ queryKey: ['admin', 'shop-detail', vars.shopId] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useUpdateAdminShopDocumentStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      shopId,
      docId,
      status,
    }: {
      shopId: string;
      docId: string;
      status: 'approved' | 'rejected' | 'pending';
    }) => adminApi.updateAdminShopDocumentStatus(shopId, docId, status),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['admin', 'shop-detail', vars.shopId] });
      qc.invalidateQueries({ queryKey: ['admin', 'shops'] });
    },
  });
}

export function useAdminShopAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ shopId, action }: { shopId: string; action: 'approve' | 'reject' | 'suspend' }) => {
      if (action === 'approve') return adminApi.approveShop(shopId);
      if (action === 'reject') return adminApi.rejectShop(shopId);
      return adminApi.suspendShop(shopId);
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['admin', 'shops'] });
      qc.invalidateQueries({ queryKey: ['admin', 'shop-detail', vars.shopId] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      qc.invalidateQueries({ queryKey: ['shops'] });
    },
  });
}

export function useAdminUsers(params?: {
  role?: string;
  status?: 'active' | 'blocked';
  q?: string;
  page?: number;
  limit?: number;
}) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: () => adminApi.getAdminUsers(params),
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}

export function useToggleBanUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminApi.toggleBanUser,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
}

export function useAdminUserDetail(userId: string | null) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'users', 'detail', userId],
    queryFn: () => adminApi.getUserDetail(userId!),
    enabled: isAuthenticated && Boolean(userId),
    staleTime: 30 * 1000,
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminApi.deleteUser,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
}

export function useConvertUserToSeller() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminApi.convertUserToSeller,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
}

export function useRequestShopDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      shopId,
      docType,
      message,
    }: {
      shopId: string;
      docType: string;
      message?: string;
    }) => adminApi.requestShopDocument(shopId, docType, message),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['admin', 'shop-detail', vars.shopId] });
      qc.invalidateQueries({ queryKey: ['admin', 'shops'] });
    },
  });
}

export function useAdminPayments(params?: {
  from?: string;
  to?: string;
  status?: string;
  source?: string;
  q?: string;
  page?: number;
  limit?: number;
}) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'payments', params],
    queryFn: () => adminApi.getAdminPayments(params),
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}

export function useAdminPaymentDetail(paymentId: string | null) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'payments', 'detail', paymentId],
    queryFn: () => adminApi.getAdminPaymentDetail(paymentId as string),
    enabled: isAuthenticated && Boolean(paymentId),
    staleTime: 60 * 1000,
  });
}

export function useFlaggedProducts(params?: { all?: boolean; page?: number }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'flagged-products', params],
    queryFn: () => adminApi.getFlaggedProducts(params),
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}

export function useModerateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, action }: { productId: string; action: 'approve' | 'remove' | 'flag' }) =>
      adminApi.moderateProduct(productId, action),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'flagged-products'] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useAdminOrders(params?: { status?: string; q?: string; page?: number; limit?: number }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'orders', params],
    queryFn: () => adminApi.getAdminOrders(params),
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}

export function useUpdateAdminOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: string }) =>
      adminApi.updateAdminOrderStatus(orderId, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'orders'] }),
  });
}

export function useAdminCategories() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: adminApi.getAdminCategories,
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  });
}

export function useCreateAdminCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminApi.createAdminCategory,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'categories'] });
      qc.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}

export function useUpdateAdminCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Category> }) =>
      adminApi.updateAdminCategory(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'categories'] });
      qc.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}
export function useDeleteAdminCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminApi.deleteAdminCategory,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'categories'] });
      qc.invalidateQueries({ queryKey: ['categories'] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
  });
}
export function useAdminPayouts(params?: { status?: string; q?: string; page?: number; limit?: number }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'payouts', params],
    queryFn: () => adminApi.getAdminPayouts(params),
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}
export function useProcessAdminPayouts() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminApi.processAdminPayouts,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'payouts'] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
  });
}

export function useAdminCommission() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'commission'],
    queryFn: adminApi.getAdminCommission,
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  });
}

export function useUpdateAdminCommission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ shopId, rate }: { shopId: string; rate: number }) =>
      adminApi.updateAdminCommission(shopId, rate),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['admin', 'shops'] });
      qc.invalidateQueries({ queryKey: ['admin', 'shop-detail', vars.shopId] });
      qc.invalidateQueries({ queryKey: ['admin', 'commission'] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
  });
}

export function useUpdateAdminShopLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ shopId, payload }: { shopId: string; payload: UpdateShopLocationPayload }) =>
      adminApi.updateAdminShopLocation(shopId, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['admin', 'shop-detail', vars.shopId] });
      qc.invalidateQueries({ queryKey: ['admin', 'shops'] });
      qc.invalidateQueries({ queryKey: ['shops', 'states'] });
      qc.invalidateQueries({ queryKey: ['shops'] });
    },
  });
}

export function useAdminSubscriptionPlans() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'subscription-plans'],
    queryFn: adminApi.adminGetSubscriptionPlans,
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  });
}

export function useAdminCreateSubscriptionPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminApi.adminCreateSubscriptionPlan,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'subscription-plans'] }),
  });
}

export function useAdminUpdateSubscriptionPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<SubscriptionPlan> }) =>
      adminApi.adminUpdateSubscriptionPlan(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'subscription-plans'] }),
  });
}

export function useAdminEmailTemplates() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'email-templates'],
    queryFn: adminEmailApi.getAdminEmailTemplates,
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });
}

export function useAdminEmailSettings() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'email-settings'],
    queryFn: adminEmailApi.getAdminEmailSettings,
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}

export function useSaveAdminEmailSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminEmailApi.saveAdminEmailSettings,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'email-settings'] }),
  });
}

export function useAdminEmailLogs(params?: { status?: string; q?: string; page?: number; limit?: number }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['admin', 'email-logs', params],
    queryFn: () => adminEmailApi.getAdminEmailLogs(params),
    enabled: isAuthenticated,
    staleTime: 15 * 1000,
  });
}

export function useSeedDemoCatalog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminEmailApi.seedDemoCatalog,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'shops'] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      qc.invalidateQueries({ queryKey: ['shops'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}
