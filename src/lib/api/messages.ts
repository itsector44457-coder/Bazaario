import { apiFetch, apiFetchWithMeta, QueryParams } from './client';
import type { Conversation, Message, PaginationMeta } from './types';

export async function getConversations(): Promise<Conversation[]> {
  const data = await apiFetch<Conversation[]>('/messages/conversations');
  return Array.isArray(data) ? data : [];
}

export async function getMessages(
  shopId: string,
  params?: { page?: number; customer_id?: string }
): Promise<{ messages: Message[]; meta: PaginationMeta }> {
  const { data, meta } = await apiFetchWithMeta<Message[]>(`/messages/conversations/${shopId}`, {
    params: params as QueryParams,
  });
  return { messages: Array.isArray(data) ? data : [], meta };
}

export async function sendMessage(
  shopId: string,
  content: string,
  receiverId?: string
): Promise<Message> {
  return apiFetch<Message>(`/messages/conversations/${shopId}`, {
    method: 'POST',
    body: JSON.stringify({ content, receiver_id: receiverId }),
  });
}

export async function markRead(shopId: string): Promise<void> {
  await apiFetch(`/messages/conversations/${shopId}/read`, { method: 'PATCH' });
}
