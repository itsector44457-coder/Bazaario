import type { Metadata } from 'next';

/**
 * Central SEO configuration for Bazaario.
 *
 * Set NEXT_PUBLIC_SITE_URL in production (for example https://bazaario.online)
 * so canonicals, Open Graph URLs, robots.txt and sitemap.xml always use the
 * correct public domain.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://bazaario.online').replace(
  /\/+$/,
  ''
);

export const SITE_NAME = 'Bazaario';
export const SITE_TITLE = 'Bazaario – Hyperlocal Marketplace | Shop Local Stores Near You';
export const SITE_DESCRIPTION =
  'Shop groceries, electronics, fashion, medicines and daily essentials from local stores near you on Bazaario. Discover nearby shops, today’s deals, product rentals and fast local delivery.';
export const SITE_TAGLINE = 'Your neighbourhood bazaar, online';
export const SITE_EMAIL = 'connect@bazaario.online';
export const SITE_TWITTER_HANDLE = '@bazaario';
export const SITE_TWITTER_URL = 'https://twitter.com/bazaario';
export const SITE_LOGO_PATH = '/Images/logo-cropped.png';

export const SITE_KEYWORDS = [
  'Bazaario',
  'hyperlocal marketplace',
  'shop local stores near me',
  'nearby shops',
  'online grocery',
  'electronics near me',
  'fashion stores near me',
  'medicines delivery',
  'deals of the day',
  'local delivery',
  'rent products near me',
  'sell on Bazaario',
  'register your shop',
];

export const NOINDEX_METADATA: Metadata = {
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
      'max-image-preview': 'none',
      'max-snippet': 0,
      'max-video-preview': 0,
    },
  },
};

export function absoluteUrl(path = '/'): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalizedPath}`;
}

export function cleanText(value?: string | null): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

export function truncateText(value?: string | null, maxLength = 160): string {
  const text = cleanText(value);
  if (text.length <= maxLength) return text;

  const sliced = text.slice(0, maxLength + 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const candidate = lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced.slice(0, maxLength);
  return `${candidate.trim()}…`;
}

export function uniqueStrings(values: Array<string | null | undefined>): string[] {
  return Array.from(new Set(values.map((value) => cleanText(value)).filter(Boolean)));
}
