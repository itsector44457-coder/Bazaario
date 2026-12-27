import { cache } from 'react';
import type { Category, PaginationMeta, Product, RentalItem, Shop } from '@/lib/api/types';

const API_BASE_URL = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:5000/api/v1'
).replace(/\/+$/, '');

interface ApiResponse<T> {
  data: T;
  meta?: PaginationMeta;
}

async function fetchApi<T>(path: string, revalidate = 3600): Promise<T | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Accept: 'application/json' },
      next: { revalidate },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const json = (await response.json()) as ApiResponse<T>;
    return json.data ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchApiWithMeta<T>(path: string): Promise<ApiResponse<T[]> | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Accept: 'application/json' },
      next: { revalidate: 3600 },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const json = (await response.json()) as ApiResponse<T[]>;
    return {
      data: Array.isArray(json.data) ? json.data : [],
      meta: json.meta,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export const fetchProductForSeo = cache(async (id: string): Promise<Product | null> => {
  return fetchApi<Product>(`/products/${encodeURIComponent(id)}`);
});

export const fetchShopForSeo = cache(async (id: string): Promise<Shop | null> => {
  return fetchApi<Shop>(`/shops/${encodeURIComponent(id)}`);
});

export const fetchRentalForSeo = cache(async (id: string): Promise<RentalItem | null> => {
  return fetchApi<RentalItem>(`/rental/${encodeURIComponent(id)}`);
});

export async function fetchCategoriesForSeo(): Promise<Category[]> {
  const categories = await fetchApi<Category[]>('/categories');
  return Array.isArray(categories) ? categories : [];
}

async function fetchPaginatedItems<T>(path: string, maxItems: number, pageSize = 100): Promise<T[]> {
  const items: T[] = [];
  let page = 1;

  while (items.length < maxItems) {
    const separator = path.includes('?') ? '&' : '?';
    const result = await fetchApiWithMeta<T>(`${path}${separator}page=${page}&limit=${pageSize}`);
    if (!result || result.data.length === 0) break;

    items.push(...result.data.slice(0, maxItems - items.length));
    const totalPages = result.meta?.totalPages ?? 1;
    if (page >= totalPages) break;
    page += 1;
  }

  return items;
}

export async function fetchSitemapProducts(): Promise<Product[]> {
  return fetchPaginatedItems<Product>('/products', 10000);
}

export async function fetchSitemapShops(): Promise<Shop[]> {
  return fetchPaginatedItems<Shop>('/shops', 2000);
}

export async function fetchSitemapRentals(): Promise<RentalItem[]> {
  return fetchPaginatedItems<RentalItem>('/rental', 1000);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface CategoryLandingData {
  category: Category;
  products: Product[];
  meta?: PaginationMeta;
}

export async function fetchCategoryLanding(identifier: string): Promise<CategoryLandingData | null> {
  const categories = await fetchCategoriesForSeo();
  const normalizedIdentifier = decodeURIComponent(identifier).trim();
  const normalizedSlug = slugify(normalizedIdentifier);

  const category =
    categories.find((item) => item.slug === normalizedIdentifier || item.id === normalizedIdentifier) ??
    categories.find((item) => slugify(item.slug) === normalizedSlug || slugify(item.name) === normalizedSlug);

  if (!category) return null;

  const result = await fetchApiWithMeta<Product>(
    `/products?category=${encodeURIComponent(category.slug || category.id)}&page=1&limit=24&sort=created_at`
  );

  return {
    category,
    products: result?.data ?? [],
    meta: result?.meta,
  };
}
