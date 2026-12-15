'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as rentalApi from '../api/rental';
import { useAuthStore } from '../store/authStore';

export function useRentals(params?: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: ['rentals', params],
    queryFn: () => rentalApi.getRentals(params),
    staleTime: 2 * 60 * 1000,
  });
}

export function useRental(id: string) {
  return useQuery({
    queryKey: ['rentals', 'detail', id],
    queryFn: () => rentalApi.getRental(id),
    enabled: Boolean(id),
    staleTime: 2 * 60 * 1000,
  });
}

export function useRentalCart() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['rentals', 'cart'],
    queryFn: rentalApi.getRentalCart,
    enabled: isAuthenticated,
  });
}

export function useAddToRentalCart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: rentalApi.addToRentalCart,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rentals', 'cart'] }),
  });
}

export function useRemoveRentalCartItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: rentalApi.removeRentalCartItem,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rentals', 'cart'] }),
  });
}

export function useRentalOrders() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['rentals', 'orders'],
    queryFn: rentalApi.getRentalOrders,
    enabled: isAuthenticated,
  });
}

export function usePlaceRentalOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: rentalApi.placeRentalOrder,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['rentals', 'cart'] });
      qc.invalidateQueries({ queryKey: ['rentals', 'orders'] });
    },
  });
}
