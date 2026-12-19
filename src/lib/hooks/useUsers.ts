'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as usersApi from '../api/users';
import { useAuthStore } from '../store/authStore';

export function useAddresses() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['users', 'addresses'],
    queryFn: usersApi.getAddresses,
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });
}

export function useAddAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usersApi.addAddress,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users', 'addresses'] }),
  });
}

export function useDeleteAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usersApi.deleteAddress,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users', 'addresses'] }),
  });
}
export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usersApi.updateMe,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}
