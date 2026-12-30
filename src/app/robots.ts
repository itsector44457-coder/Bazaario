import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo/site';

// Paths that must never be indexed: authenticated/admin areas, checkout and
// account flows, and internal component-preview routes.
// NOTE: robots.txt is a crawler guideline, not a security boundary — these
// areas are additionally protected by server-side authentication.
const PRIVATE_DISALLOWS = [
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
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: PRIVATE_DISALLOWS,
      },
      // AI-assisted search crawlers: same public access as Google/Bing.
      // OAI-SearchBot powers ChatGPT Search discovery (separate from GPTBot,
      // which is used for model training — see note below).
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: PRIVATE_DISALLOWS,
      },
      {
        userAgent: 'Bingbot',
        allow: '/',
        disallow: PRIVATE_DISALLOWS,
      },
      {
        userAgent: 'OAI-SearchBot',
        allow: '/',
        disallow: PRIVATE_DISALLOWS,
      },
      {
        userAgent: 'PerplexityBot',
        allow: '/',
        disallow: PRIVATE_DISALLOWS,
      },
      {
        userAgent: 'Claude-SearchBot',
        allow: '/',
        disallow: PRIVATE_DISALLOWS,
      },
      {
        userAgent: 'Amazonbot',
        allow: '/',
        disallow: PRIVATE_DISALLOWS,
      },
      // AI training crawlers (GPTBot, CCBot, Google-Extended, ClaudeBot,
      // anthropic-ai) intentionally fall under the '*' rule above, preserving
      // the site's previous policy. To opt OUT of training crawlers, add
      // explicit groups for those agents with `disallow: '/'` here.
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
