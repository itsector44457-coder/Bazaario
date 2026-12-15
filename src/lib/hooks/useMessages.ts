'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as messagesApi from '../api/messages';
import { useAuthStore } from '../store/authStore';

export function useConversations() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['conversations'],
    queryFn: messagesApi.getConversations,
    enabled: isAuthenticated,
    staleTime: 20 * 1000,
    refetchInterval: 25 * 1000,
  });
}

export function useMessages(shopId: string, customerId?: string) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['messages', shopId, customerId ?? 'all'],
    queryFn: () => messagesApi.getMessages(shopId, { customer_id: customerId }),
    enabled: isAuthenticated && Boolean(shopId),
    staleTime: 10 * 1000,
    refetchInterval: 15 * 1000,
  });
}

export function useSendMessage(shopId: string, customerId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ content, receiverId }: { content: string; receiverId?: string }) =>
      messagesApi.sendMessage(shopId, content, receiverId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['messages', shopId, customerId ?? 'all'] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useMarkMessagesRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (shopId: string) => messagesApi.markRead(shopId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['conversations'] }),
  });
}
