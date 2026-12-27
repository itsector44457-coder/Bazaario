import { Suspense } from 'react';
import type { Metadata } from 'next';
import ShopProfileClientPage from './ShopProfileClientPage';
import JsonLd from '@/components/seo/JsonLd';
import { fetchShopForSeo } from '@/lib/seo/server-data';
import { breadcrumbSchema, shopSchema } from '@/lib/seo/schema';
import { absoluteUrl, truncateText, uniqueStrings } from '@/lib/seo/site';

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const shop = await fetchShopForSeo(id);
  const canonical = absoluteUrl(`/shop/${id}`);

  if (!shop) {
    return {
      title: { absolute: 'Shop Not Found | Bazaario' },
      description: 'This shop is unavailable on Bazaario. Discover other local stores near you.',
      alternates: { canonical },
      robots: { index: false, follow: true },
    };
  }

  const title = shop.city ? `${shop.name} in ${shop.city}` : shop.name;
  const description = truncateText(
    shop.description ||
      `Shop ${shop.name}${shop.city ? ` in ${shop.city}` : ''} on Bazaario. Browse products, offers, ratings, delivery options and store timings from this local shop near you.`
  );
  const image = shop.photo_url ? absoluteUrl(shop.photo_url) : undefined;
  const url = absoluteUrl(`/shop/${shop.id}`);
  const isIndexable = !shop.status || shop.status === 'approved';

  return {
    title,
    description,
    keywords: uniqueStrings([
      shop.name,
      shop.category_name,
      shop.city,
      `${shop.name} ${shop.city ?? ''}`.trim(),
      'local shop near me',
      'shop products online',
    ]),
    alternates: { canonical: url },
    robots: {
      index: isIndexable,
      follow: true,
      googleBot: {
        index: isIndexable,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    openGraph: {
      type: 'website',
      url,
      title,
      description,
      siteName: 'Bazaario',
      images: image ? [{ url: image, alt: `${shop.name} storefront` }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ShopDynamicProfilePage({ params }: Props) {
  const { id } = await params;
  const shop = await fetchShopForSeo(id);

  return (
    <>
      {shop && (
        <>
          <JsonLd data={shopSchema(shop)} />
          <JsonLd
            data={breadcrumbSchema([
              { name: 'Home', path: '/' },
              { name: 'Local Stores', path: '/local' },
              { name: shop.name, path: `/shop/${shop.id}` },
            ])}
          />
        </>
      )}
      <Suspense>
        <ShopProfileClientPage />
      </Suspense>
    </>
  );
}
