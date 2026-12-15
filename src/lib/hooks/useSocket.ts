'use client';

import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { SOCKET_URL, getToken } from '../api/client';
import { useAuthStore } from '../store/authStore';
import type { Message } from '../api/types';

export function useChatSocket(shopId?: string, customerId?: string) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const accessToken = useAuthStore((s) => s.accessToken);
  const qc = useQueryClient();
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [typingUserId, setTypingUserId] = useState<string | null>(null);

  useEffect(() => {
    const token = accessToken ?? getToken();
    if (!isAuthenticated || !token) return;

    const socket = io(`${SOCKET_URL}/chat`, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      if (shopId) {
        socket.emit('join_conversation', { shopId, customerId });
      }
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('new_message', (msg: Message) => {
      qc.invalidateQueries({ queryKey: ['messages', msg.shop_id] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
    });

    socket.on('typing_indicator', (payload: { userId: string; shopId: string }) => {
      if (!shopId || payload.shopId === shopId) {
        setTypingUserId(payload.userId);
        setTimeout(() => setTypingUserId(null), 2500);
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [isAuthenticated, accessToken, shopId, customerId, qc]);

  useEffect(() => {
    if (connected && socketRef.current && shopId) {
      socketRef.current.emit('join_conversation', { shopId, customerId });
    }
  }, [connected, shopId, customerId]);

  const emitTyping = (targetShopId: string) => {
    socketRef.current?.emit('typing', { shopId: targetShopId });
  };

  return { connected, typingUserId, emitTyping, socket: socketRef.current };
}
