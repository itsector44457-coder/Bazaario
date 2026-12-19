import { apiFetch, apiFetchWithMeta, QueryParams } from './client';
import type { Notification, PaginationMeta } from './types';

export async function getNotifications(params?: {
  unread?: boolean;
  page?: number;
  limit?: number;
}): Promise<{ notifications: Notification[]; meta: PaginationMeta }> {
  const { data, meta } = await apiFetchWithMeta<Notification[]>('/notifications', {
    params: params as QueryParams,
  });
  return { notifications: Array.isArray(data) ? data : [], meta };
}

export async function getUnreadNotificationCount(): Promise<number> {
  const data = await apiFetch<{ count: number }>('/notifications/unread-count');
  return data?.count ?? 0;
}

export async function markNotificationRead(id: string): Promise<Notification> {
  return apiFetch<Notification>(`/notifications/${id}/read`, { method: 'PATCH' });
}

export async function markAllNotificationsRead(): Promise<{ updated_count: number }> {
  return apiFetch<{ updated_count: number }>('/notifications/read-all', { method: 'PATCH' });
}
