import { apiFetch } from './client';
import type { Category } from './types';

/** Active platform categories (admin-managed) with rolled-up sub/product counts. */
export async function getCategories(): Promise<Category[]> {
  const data = await apiFetch<Category[]>('/categories');
  return Array.isArray(data) ? data : [];
}
