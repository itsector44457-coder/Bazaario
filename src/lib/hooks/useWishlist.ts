'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as wishlistApi from '../api/wishlist';
import { useAuthStore } from '../store/authStore';

export const WISHLIST_KEY = ['wishlist'] as const;

export function useWishlist() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: WISHLIST_KEY,
    queryFn: wishlistApi.getWishlist,
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  });
}

export function useToggleWishlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: wishlistApi.toggleWishlist,
    onSuccess: () => qc.invalidateQueries({ queryKey: WISHLIST_KEY }),
  });
}
export function useRemoveWishlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: wishlistApi.removeWishlist,
    onSuccess: () => qc.invalidateQueries({ queryKey: WISHLIST_KEY }),
  });
}
