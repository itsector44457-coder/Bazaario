import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin/',
          '/api/',
          '/components/',
          '/seller/',
          '/seller-products/',
          '/seller-orders/',
          '/seller-earnings/',
          '/seller-messages/',
          '/seller-settings/',
          '/seller-verification/',
          '/seller-add-product/',
          '/cart/',
          '/checkout/',
          '/checkout',
          '/orders/',
          '/order-success/',
          '/order-tracking/',
          '/messages/',
          '/set-password/',
          '/rental/cart/',
          '/rental/success/',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
