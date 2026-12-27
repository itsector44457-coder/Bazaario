import { Suspense } from 'react';
import type { Metadata } from 'next';
import RentalDetailClientPage from './RentalDetailClientPage';
import JsonLd from '@/components/seo/JsonLd';
import { fetchRentalForSeo } from '@/lib/seo/server-data';
import { breadcrumbSchema, rentalSchema } from '@/lib/seo/schema';
import { absoluteUrl, truncateText } from '@/lib/seo/site';

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const item = await fetchRentalForSeo(id);
  const canonical = absoluteUrl(`/rental/${id}`);

  if (!item) {
    return {
      title: { absolute: 'Rental Product Not Found | Bazaario' },
      description: 'This rental product is unavailable on Bazaario. Browse other products available for rent near you.',
      alternates: { canonical },
      robots: { index: false, follow: true },
    };
  }

  const title = `${item.name} for Rent`;
  const priceLabel = `₹${Number(item.price_per_day || 0).toLocaleString('en-IN')}/day`;
  const description = truncateText(
    item.description ||
      `Rent ${item.name} on Bazaario at ${priceLabel}${item.shop_name ? ` from ${item.shop_name}` : ''}${item.shop_city ? ` in ${item.shop_city}` : ''}. Check availability, deposit and rental terms.`
  );
  const images = item.images?.filter(Boolean).map((image) => absoluteUrl(image));
  const url = absoluteUrl(`/rental/${item.id}`);

  return {
    title,
    description,
    keywords: [item.name, 'rent products near me', 'equipment rental', item.shop_name, item.shop_city].filter(
      Boolean
    ) as string[],
    alternates: { canonical: url },
    robots: {
      index: Boolean(item.is_active),
      follow: true,
    },
    openGraph: {
      type: 'website',
      url,
      title,
      description,
      siteName: 'Bazaario',
      images: images?.length ? images.map((image) => ({ url: image, alt: item.name })) : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: images?.length ? images : undefined,
    },
  };
}

export default async function RentalDetailPage({ params }: Props) {
  const { id } = await params;
  const item = await fetchRentalForSeo(id);

  return (
    <>
      {item && (
        <>
          <JsonLd data={rentalSchema(item)} />
          <JsonLd
            data={breadcrumbSchema([
              { name: 'Home', path: '/' },
              { name: 'Rentals', path: '/rental' },
              { name: item.name, path: `/rental/${item.id}` },
            ])}
          />
        </>
      )}
      <Suspense>
        <RentalDetailClientPage />
      </Suspense>
    </>
  );
}
