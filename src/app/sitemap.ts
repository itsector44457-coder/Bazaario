import type { MetadataRoute } from 'next';
import {
  fetchCategoriesForSeo,
  fetchSitemapProducts,
  fetchSitemapRentals,
  fetchSitemapShops,
} from '@/lib/seo/server-data';
import { SITE_URL, absoluteUrl } from '@/lib/seo/site';

export const revalidate = 3600;

function parseDate(value?: string): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function uniqueEntries(entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
  const byUrl = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const entry of entries) {
    if (!byUrl.has(entry.url)) byUrl.set(entry.url, entry);
  }
  return Array.from(byUrl.values());
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [products, shops, rentals, categories] = await Promise.all([
    fetchSitemapProducts().catch(() => []),
    fetchSitemapShops().catch(() => []),
    fetchSitemapRentals().catch(() => []),
    fetchCategoriesForSeo().catch(() => []),
  ]);

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: absoluteUrl('/deals'),
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: absoluteUrl('/local'),
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: absoluteUrl('/categories'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: absoluteUrl('/rental'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.75,
    },
    {
      url: absoluteUrl('/seller-registration'),
      changeFrequency: 'monthly',
      priority: 0.65,
    },
    {
      url: absoluteUrl('/faq'),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: absoluteUrl('/contact'),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: absoluteUrl('/privacy-policy'),
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: absoluteUrl('/terms-and-conditions'),
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: absoluteUrl('/refund-policy'),
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: absoluteUrl('/shipping-policy'),
      changeFrequency: 'yearly',
      priority: 0.4,
    },
  ];

  const categoryEntries: MetadataRoute.Sitemap = categories
    .filter((category) => category.slug && category.is_active !== false)
    .map((category) => ({
      url: absoluteUrl(`/category/${encodeURIComponent(category.slug)}`),
      lastModified: parseDate(category.created_at) ?? now,
      changeFrequency: 'weekly' as const,
      priority: 0.85,
    }));

  const productEntries: MetadataRoute.Sitemap = products
    .filter((product) => product.id && product.is_active !== false && product.status !== 'draft')
    .map((product) => ({
      url: absoluteUrl(`/product/${encodeURIComponent(product.id)}`),
      lastModified: parseDate(product.created_at) ?? now,
      changeFrequency: 'weekly' as const,
      priority: product.is_featured ? 0.9 : 0.8,
      images: product.images?.filter(Boolean).map((image) => absoluteUrl(image)),
    }));

  const shopEntries: MetadataRoute.Sitemap = shops
    .filter((shop) => shop.id && (!shop.status || shop.status === 'approved'))
    .map((shop) => ({
      url: absoluteUrl(`/shop/${encodeURIComponent(shop.id)}`),
      lastModified: parseDate(shop.created_at) ?? now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
      images: shop.photo_url ? [absoluteUrl(shop.photo_url)] : undefined,
    }));

  const rentalEntries: MetadataRoute.Sitemap = rentals
    .filter((rental) => rental.id && rental.is_active)
    .map((rental) => ({
      url: absoluteUrl(`/rental/${encodeURIComponent(rental.id)}`),
      lastModified: parseDate(rental.created_at) ?? now,
      changeFrequency: 'weekly' as const,
      priority: 0.75,
      images: rental.images?.filter(Boolean).map((image) => absoluteUrl(image)),
    }));

  return uniqueEntries([
    ...staticEntries,
    ...categoryEntries,
    ...productEntries,
    ...shopEntries,
    ...rentalEntries,
  ]);
}
