import type { Category, Product, RentalItem, Shop } from '@/lib/api/types';
import {
  SITE_DESCRIPTION,
  SITE_EMAIL,
  SITE_LOGO_PATH,
  SITE_NAME,
  SITE_TWITTER_URL,
  SITE_URL,
  absoluteUrl,
  cleanText,
  truncateText,
} from './site';

type JsonRecord = Record<string, unknown>;

function compact<T extends JsonRecord>(record: T): T {
  return Object.fromEntries(
    Object.entries(record).filter(([, value]) => value !== undefined && value !== null && value !== '')
  ) as T;
}

export function organizationSchema(): JsonRecord {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: absoluteUrl(SITE_LOGO_PATH),
    description: SITE_DESCRIPTION,
    email: SITE_EMAIL,
    sameAs: [SITE_TWITTER_URL],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: SITE_EMAIL,
      availableLanguage: ['English', 'Hindi'],
    },
  };
}

export function websiteSchema(): JsonRecord {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    publisher: { '@id': `${SITE_URL}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function breadcrumbSchema(items: Array<{ name: string; path?: string }>): JsonRecord {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) =>
      compact({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: item.path ? absoluteUrl(item.path) : undefined,
      })
    ),
  };
}

function availability(inStock: boolean): string {
  return inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';
}

function aggregateRating(rating?: number, reviewsCount?: number): JsonRecord | undefined {
  const ratingValue = Number(rating ?? 0);
  const count = Number(reviewsCount ?? 0);
  if (!Number.isFinite(ratingValue) || ratingValue <= 0 || count <= 0) return undefined;

  return {
    '@type': 'AggregateRating',
    ratingValue: String(ratingValue),
    reviewCount: String(count),
  };
}

export function productSchema(product: Product): JsonRecord {
  const productUrl = `/product/${product.id}`;
  const shopUrl = product.shop_id ? `/shop/${product.shop_id}` : undefined;
  const sellerName = cleanText(product.shop_name) || undefined;
  const description =
    truncateText(
      product.description ||
        `${product.name} available on Bazaario from ${sellerName ?? 'a local store'}${product.shop_city ? ` in ${product.shop_city}` : ''}.`
    ) || undefined;

  return compact({
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${absoluteUrl(productUrl)}#product`,
    name: product.name,
    description,
    image: product.images?.filter(Boolean).map((image) => absoluteUrl(image)),
    url: absoluteUrl(productUrl),
    sku: product.sku || undefined,
    brand: product.brand
      ? {
          '@type': 'Brand',
          name: product.brand,
        }
      : undefined,
    category: product.category_name || undefined,
    aggregateRating: aggregateRating(product.rating, product.reviews_count),
    offers: compact({
      '@type': 'Offer',
      url: absoluteUrl(productUrl),
      priceCurrency: 'INR',
      price: String(product.price),
      availability: availability(Boolean(product.in_stock && product.stock_count > 0)),
      itemCondition: 'https://schema.org/NewCondition',
      seller: sellerName
        ? compact({
            '@type': 'Store',
            name: sellerName,
            url: shopUrl ? absoluteUrl(shopUrl) : undefined,
          })
        : undefined,
    }),
  });
}

function normalizeTime(value?: string): string | undefined {
  const match = cleanText(value).match(/^(\d{2}:\d{2})/);
  return match?.[1];
}

export function shopSchema(shop: Shop): JsonRecord {
  const shopUrl = `/shop/${shop.id}`;
  const openTime = normalizeTime(shop.open_time);
  const closeTime = normalizeTime(shop.close_time);
  const address = compact({
    '@type': 'PostalAddress',
    streetAddress: shop.address || undefined,
    addressLocality: shop.city || undefined,
    postalCode: shop.pincode || undefined,
    addressCountry: 'IN',
  });

  return compact({
    '@context': 'https://schema.org',
    '@type': 'Store',
    '@id': `${absoluteUrl(shopUrl)}#store`,
    name: shop.name,
    description:
      truncateText(shop.description || `${shop.name} on Bazaario${shop.city ? ` in ${shop.city}` : ''}.`) ||
      undefined,
    image: shop.photo_url ? absoluteUrl(shop.photo_url) : undefined,
    url: absoluteUrl(shopUrl),
    telephone: shop.phone || undefined,
    address: Object.keys(address).length > 1 ? address : undefined,
    geo:
      shop.lat !== undefined && shop.lng !== undefined
        ? {
            '@type': 'GeoCoordinates',
            latitude: shop.lat,
            longitude: shop.lng,
          }
        : undefined,
    openingHoursSpecification:
      openTime && closeTime
        ? {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
            opens: openTime,
            closes: closeTime,
          }
        : undefined,
    aggregateRating: aggregateRating(shop.rating, shop.reviews_count),
  });
}

export function rentalSchema(item: RentalItem): JsonRecord {
  const rentalUrl = `/rental/${item.id}`;
  const sellerName = cleanText(item.shop_name) || undefined;

  return compact({
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${absoluteUrl(rentalUrl)}#product`,
    name: item.name,
    description:
      truncateText(item.description || `${item.name} available for rent on Bazaario.`) || undefined,
    image: item.images?.filter(Boolean).map((image) => absoluteUrl(image)),
    url: absoluteUrl(rentalUrl),
    category: 'Rental',
    offers: compact({
      '@type': 'Offer',
      url: absoluteUrl(rentalUrl),
      priceCurrency: 'INR',
      price: String(item.price_per_day),
      availability: availability(Boolean(item.is_active)),
      itemCondition: 'https://schema.org/NewCondition',
      seller: sellerName
        ? compact({
            '@type': 'Store',
            name: sellerName,
            url: item.shop_id ? absoluteUrl(`/shop/${item.shop_id}`) : undefined,
          })
        : undefined,
    }),
  });
}

export function categoryItemListSchema(category: Category, products: Product[]): JsonRecord {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${category.name} products on Bazaario`,
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: absoluteUrl(`/product/${product.id}`),
      name: product.name,
      image: product.images?.[0] ? absoluteUrl(product.images[0]) : undefined,
    })),
  };
}
