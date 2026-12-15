import { apiFetch } from './client';
import type { Address, User } from './types';

export async function getMe(): Promise<User> {
  return apiFetch<User>('/users/me');
}

export async function updateMe(data: { name?: string; avatar_url?: string }): Promise<User> {
  return apiFetch<User>('/users/me', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function getAddresses(): Promise<Address[]> {
  const data = await apiFetch<Address[]>('/users/me/addresses');
  return Array.isArray(data) ? data : [];
}

export async function addAddress(data: {
  label: string;
  address_line: string;
  city: string;
  pincode: string;
  is_default?: boolean;
}): Promise<Address> {
  return apiFetch<Address>('/users/me/addresses', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function deleteAddress(id: string): Promise<void> {
  await apiFetch(`/users/me/addresses/${id}`, { method: 'DELETE' });
}
