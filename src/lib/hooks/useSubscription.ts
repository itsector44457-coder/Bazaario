'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as subscriptionApi from '../api/subscription';
import { useAuthStore } from '../store/authStore';

export function useSubscriptionPlan() {
  return useQuery({
    queryKey: ['subscription', 'plan'],
    queryFn: subscriptionApi.getSubscriptionPlan,
    staleTime: 5 * 60 * 1000,
  });
}

export function useSubscriptionStatus() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['subscription', 'status'],
    queryFn: subscriptionApi.getSubscriptionStatus,
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}

export function useCreateSubscriptionOrder() {
  return useMutation({
    mutationFn: (shopId?: string) => subscriptionApi.createSubscriptionOrder(shopId),
  });
}

export function useVerifySubscriptionPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: subscriptionApi.verifySubscriptionPayment,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['subscription', 'status'] });
    },
  });
}
