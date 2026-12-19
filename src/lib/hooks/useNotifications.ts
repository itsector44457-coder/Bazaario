'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as notificationsApi from '../api/notifications';
import { useAuthStore } from '../store/authStore';

export const NOTIFICATION_KEYS = {
  all: ['notifications'] as const,
  list: (unread?: boolean) => ['notifications', 'list', unread ? 'unread' : 'all'] as const,
  unreadCount: ['notifications', 'unread-count'] as const,
};

export function useNotifications(params?: { unread?: boolean; page?: number; limit?: number }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: NOTIFICATION_KEYS.list(params?.unread),
    queryFn: () => notificationsApi.getNotifications(params),
    enabled: isAuthenticated,
    staleTime: 15 * 1000,
    refetchInterval: 20 * 1000,
  });
}

export function useUnreadNotificationCount() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: NOTIFICATION_KEYS.unreadCount,
    queryFn: notificationsApi.getUnreadNotificationCount,
    enabled: isAuthenticated,
    staleTime: 15 * 1000,
    refetchInterval: 20 * 1000,
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.markNotificationRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: NOTIFICATION_KEYS.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.markAllNotificationsRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: NOTIFICATION_KEYS.all });
    },
  });
}
