import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, MapPin, Package, Star, Store } from 'lucide-react';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import JsonLd from '@/components/seo/JsonLd';
import { fetchCategoryLanding } from '@/lib/seo/server-data';
import { breadcrumbSchema, categoryItemListSchema } from '@/lib/seo/schema';
import { absoluteUrl, cleanText, truncateText } from '@/lib/seo/site';

type Props = {
  params: Promise<{ slug: string }>;
};

function formatInr(value: number): string {
  return `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const landing = await fetchCategoryLanding(slug);
  const canonical = absoluteUrl(`/category/${encodeURIComponent(slug)}`);

  if (!landing) {
    return {
      title: { absolute: 'Category Not Found | Bazaario' },
      description: 'Browse products from local stores near you on Bazaario.',
      alternates: { canonical },
      robots: { index: false, follow: true },
    };
  }

  const { category, products, meta } = landing;
  const title = `${category.name} Products Online`;
  const description = truncateText(
    category.description ||
      `Buy ${category.name.toLowerCase()} online from local stores near you on Bazaario. ${
        meta?.total ? `${meta.total} products available with local delivery and store pickup options.` : 'Compare prices, offers and ratings from nearby shops.'
      }`
  );
  const firstImage = products.find((product) => product.images?.[0])?.images[0];
  const image = firstImage ? absoluteUrl(firstImage) : undefined;
  const url = absoluteUrl(`/category/${category.slug}`);

  return {
    title,
    description,
    keywords: [
      category.name,
      `${category.name} online`,
      `${category.name} near me`,
      'buy local products online',
      'Bazaario categories',
    ],
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      url,
      title: `${title} | Bazaario`,
      description,
      siteName: 'Bazaario',
      images: image ? [{ url: image, alt: `${category.name} products on Bazaario` }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Bazaario`,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function CategoryLandingPage({ params }: Props) {
  const { slug } = await params;
  const landing = await fetchCategoryLanding(slug);

  if (!landing) notFound();

  const { category, products, meta } = landing;
  const categoryPath = `/category/${category.slug}`;

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-900 antialiased">
      <JsonLd
        data={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Categories', path: '/categories' },
          { name: category.name, path: categoryPath },
        ])}
      />
      <JsonLd data={categoryItemListSchema(category, products)} />

      <Navbar selectedCategory={category.slug} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 text-xs font-semibold text-slate-500">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-emerald-700">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/categories" className="hover:text-emerald-700">
                Categories
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-slate-800">
              {category.name}
            </li>
          </ol>
        </nav>

        <header className="max-w-3xl">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-700">Bazaario Category</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
            {category.name} products from local stores near you
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
            {cleanText(category.description) ||
              `Discover ${category.name.toLowerCase()} from nearby shops on Bazaario, compare prices and offers, and choose fast home delivery or store pickup where available.`}
          </p>
          {meta?.total ? (
            <p className="mt-3 text-xs font-bold text-slate-500">
              {meta.total} product{meta.total === 1 ? '' : 's'} available in this category
            </p>
          ) : null}
        </header>

        {products.length ? (
          <section aria-label={`${category.name} products`} className="mt-8">
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="group overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <Link href={`/product/${product.id}`} className="block" aria-label={product.name}>
                    <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                      {product.images?.[0] ? (
                        <Image
                          src={product.images[0]}
                          alt={product.name}
                          fill
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                          className="object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <Package className="absolute inset-0 m-auto h-10 w-10 text-slate-300" aria-hidden="true" />
                      )}
                      {product.original_price && product.original_price > product.price ? (
                        <span className="absolute left-2 top-2 rounded-full bg-emerald-600 px-2 py-1 text-[10px] font-black text-white">
                          {Math.round(((product.original_price - product.price) / product.original_price) * 100)}% OFF
                        </span>
                      ) : null}
                    </div>
                  </Link>

                  <div className="space-y-2 p-3 sm:p-4">
                    <Link href={`/product/${product.id}`} className="hover:text-emerald-700">
                      <h2 className="line-clamp-2 min-h-10 text-sm font-bold leading-5 text-slate-900">
                        {product.name}
                      </h2>
                    </Link>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500">
                      {product.rating > 0 ? (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                          {Number(product.rating).toFixed(1)}
                          {product.reviews_count ? ` (${product.reviews_count})` : ''}
                        </span>
                      ) : null}
                      {product.shop_city ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" aria-hidden="true" />
                          {product.shop_city}
                        </span>
                      ) : null}
                    </div>

                    {product.shop_id && product.shop_name ? (
                      <Link
                        href={`/shop/${product.shop_id}`}
                        className="inline-flex max-w-full items-center gap-1.5 text-[11px] font-bold text-emerald-700 hover:underline"
                      >
                        <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{product.shop_name}</span>
                      </Link>
                    ) : null}

                    <div className="flex items-baseline gap-2">
                      <span className="text-base font-black text-slate-950">{formatInr(product.price)}</span>
                      {product.original_price && product.original_price > product.price ? (
                        <span className="text-xs font-semibold text-slate-400 line-through">
                          {formatInr(product.original_price)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : (
          <section className="mt-8 rounded-3xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
            <Package className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
            <h2 className="mt-4 text-xl font-black text-slate-900">No {category.name.toLowerCase()} products listed yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              New products from local stores are added regularly. Explore today’s deals or search nearby shops.
            </p>
          </section>
        )}

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link
            href={`/search?category=${encodeURIComponent(category.slug)}`}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
          >
            View & filter all {category.name}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/deals"
            className="inline-flex items-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
          >
            Today’s deals
          </Link>
          <Link
            href="/local"
            className="inline-flex items-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
          >
            Nearby local stores
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
