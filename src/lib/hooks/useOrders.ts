'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as ordersApi from '../api/orders';
import type { PlaceOrderInput } from '../api/orders';
import { useAuthStore } from '../store/authStore';

const ORDER_KEYS = {
  all: ['orders'] as const,
  list: (page: number, status?: string) => ['orders', 'list', page, status ?? 'all'] as const,
  detail: (id: string) => ['orders', 'detail', id] as const,
  tracking: (id: string) => ['orders', 'track', id] as const,
};

export function useOrders(page = 1, status?: string) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ORDER_KEYS.list(page, status),
    queryFn: () => ordersApi.getOrders(page, status),
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}

export function useOrder(id: string) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ORDER_KEYS.detail(id),
    queryFn: () => ordersApi.getOrder(id),
    enabled: isAuthenticated && Boolean(id),
  });
}

export function useOrderTracking(id: string) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ORDER_KEYS.tracking(id),
    queryFn: () => ordersApi.trackOrder(id),
    enabled: isAuthenticated && Boolean(id),
    refetchInterval: 20 * 1000,
  });
}

export function usePlaceOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: PlaceOrderInput) => ordersApi.placeOrder(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ORDER_KEYS.all });
      qc.invalidateQueries({ queryKey: ['cart'] });
    },
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ordersApi.cancelOrder,
    onSuccess: () => qc.invalidateQueries({ queryKey: ORDER_KEYS.all }),
  });
}
