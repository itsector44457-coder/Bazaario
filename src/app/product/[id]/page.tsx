import { Suspense } from 'react';
import type { Metadata } from 'next';
import ProductDetailClientPage from './ProductDetailClientPage';
import JsonLd from '@/components/seo/JsonLd';
import { fetchProductForSeo } from '@/lib/seo/server-data';
import { breadcrumbSchema, productSchema } from '@/lib/seo/schema';
import { absoluteUrl, truncateText, uniqueStrings } from '@/lib/seo/site';

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await fetchProductForSeo(id);
  const canonical = absoluteUrl(`/product/${id}`);

  if (!product) {
    return {
      title: { absolute: 'Product Not Found | Bazaario' },
      description: 'This product is unavailable on Bazaario. Browse similar products from local stores near you.',
      alternates: { canonical },
      robots: { index: false, follow: true },
    };
  }

  const title = product.name;
  const shopLabel = product.shop_name
    ? ` at ${product.shop_name}${product.shop_city ? `, ${product.shop_city}` : ''}`
    : product.shop_city
      ? ` in ${product.shop_city}`
      : '';
  const description = truncateText(
    product.description ||
      `Buy ${product.name} online on Bazaario${shopLabel}. View price, offers, availability and related products from local stores near you.`
  );
  const images = product.images?.filter(Boolean).map((image) => absoluteUrl(image));
  const url = absoluteUrl(`/product/${product.id}`);

  return {
    title,
    description,
    keywords: uniqueStrings([
      product.name,
      product.brand,
      product.category_name,
      product.shop_name,
      `${product.name} online`,
      `${product.name} near me`,
      'buy local products online',
    ]),
    alternates: { canonical: url },
    robots: {
      index: Boolean(product.is_active && product.status !== 'draft'),
      follow: true,
      googleBot: {
        index: Boolean(product.is_active && product.status !== 'draft'),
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
      images: images?.length
        ? images.map((image) => ({ url: image, alt: product.name }))
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: images?.length ? images : undefined,
    },
  };
}

export default async function ProductDynamicDetailPage({ params }: Props) {
  const { id } = await params;
  const product = await fetchProductForSeo(id);

  return (
    <>
      {product && (
        <>
          <JsonLd data={productSchema(product)} />
          <JsonLd
            data={breadcrumbSchema([
              { name: 'Home', path: '/' },
              ...(product.category_slug
                ? [{ name: product.category_name || 'Category', path: `/category/${product.category_slug}` }]
                : []),
              ...(product.shop_id && product.shop_name
                ? [{ name: product.shop_name, path: `/shop/${product.shop_id}` }]
                : []),
              { name: product.name, path: `/product/${product.id}` },
            ])}
          />
        </>
      )}
      <Suspense>
        <ProductDetailClientPage />
      </Suspense>
    </>
  );
}
