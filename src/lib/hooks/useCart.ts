'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as cartApi from '../api/cart';
import { useAuthStore } from '../store/authStore';
import { useGuestCartStore } from '../store/cartStore';
import type { CartItem } from '../api/types';

export const CART_KEY = ['cart'] as const;

export function useCart(enabled = true) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: CART_KEY,
    queryFn: cartApi.getCart,
    enabled: enabled && isAuthenticated,
    staleTime: 30 * 1000,
  });
}

export function useCartCount(enabled = true) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const guestItems = useGuestCartStore((s) => s.items);
  const { data } = useCart(enabled);
  const activeItems = isAuthenticated ? (data ?? []) : guestItems;
  return activeItems.reduce((sum, item) => sum + item.quantity, 0);
}

export function useAddToCart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity?: number }) =>
      cartApi.addToCart(productId, quantity),
    onSuccess: () => qc.invalidateQueries({ queryKey: CART_KEY }),
  });
}

export function useUpdateCartItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) =>
      cartApi.updateCartItem(productId, quantity),
    onSuccess: () => qc.invalidateQueries({ queryKey: CART_KEY }),
  });
}

export function useRemoveCartItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: cartApi.removeCartItem,
    onSuccess: () => qc.invalidateQueries({ queryKey: CART_KEY }),
  });
}

export function useClearCart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: cartApi.clearCart,
    onSuccess: () => qc.invalidateQueries({ queryKey: CART_KEY }),
  });
}

/**
 * Unified cart hook: syncs with PostgreSQL `/api/v1/cart` when logged in,
 * and falls back seamlessly to localStorage Zustand store when browsing as guest.
 */
export function useMarketplaceCart() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const guestStore = useGuestCartStore();
  const serverCartQuery = useCart();
  const addMutation = useAddToCart();
  const updateMutation = useUpdateCartItem();
  const removeMutation = useRemoveCartItem();
  const clearMutation = useClearCart();

  const items: CartItem[] = isAuthenticated
    ? (serverCartQuery.data ?? [])
    : guestStore.items;

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + Number(i.price) * i.quantity, 0);

  const addItem = async (item: {
    product_id: string;
    quantity?: number;
    name: string;
    price: number;
    original_price?: number;
    image?: string;
    shop_name?: string;
    shop_id?: string;
  }) => {
    const qty = item.quantity ?? 1;
    if (isAuthenticated) {
      await addMutation.mutateAsync({ productId: item.product_id, quantity: qty });
    } else {
      guestStore.addItem({
        product_id: item.product_id,
        quantity: qty,
        name: item.name,
        price: item.price,
        original_price: item.original_price,
        image: item.image,
        shop_name: item.shop_name,
        shop_id: item.shop_id,
      });
    }
  };

  const updateQuantity = async (productId: string, quantity: number) => {
    if (isAuthenticated) {
      await updateMutation.mutateAsync({ productId, quantity });
    } else {
      guestStore.updateQuantity(productId, quantity);
    }
  };

  const removeItem = async (productId: string) => {
    if (isAuthenticated) {
      await removeMutation.mutateAsync(productId);
    } else {
      guestStore.removeItem(productId);
    }
  };

  const clear = async () => {
    if (isAuthenticated) {
      await clearMutation.mutateAsync();
    } else {
      guestStore.clear();
    }
  };

  return {
    items,
    totalCount,
    subtotal,
    isLoading: isAuthenticated && serverCartQuery.isLoading,
    addItem,
    updateQuantity,
    removeItem,
    clear,
  };
}

export async function syncGuestCartToServer(): Promise<void> {
  const guestItems = useGuestCartStore.getState().items;
  if (!guestItems.length) return;
  for (const item of guestItems) {
    try {
      await cartApi.addToCart(item.product_id, item.quantity);
    } catch {
      // ignore invalid/out-of-stock item during merge
    }
  }
  useGuestCartStore.getState().clear();
}
