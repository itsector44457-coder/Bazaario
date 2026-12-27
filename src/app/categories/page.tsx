import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Package, Tag } from 'lucide-react';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import JsonLd from '@/components/seo/JsonLd';
import { fetchCategoriesForSeo } from '@/lib/seo/server-data';
import { breadcrumbSchema } from '@/lib/seo/schema';
import { absoluteUrl, cleanText } from '@/lib/seo/site';

export const metadata: Metadata = {
  title: 'All Categories',
  description:
    'Browse all shopping categories on Bazaario — groceries, electronics, fashion, medicines, rentals and more from local stores near you.',
  keywords: [
    'Bazaario categories',
    'shop by category',
    'local stores categories',
    'online grocery category',
    'electronics category',
    'fashion category',
  ],
  alternates: {
    canonical: absoluteUrl('/categories'),
  },
  openGraph: {
    type: 'website',
    url: absoluteUrl('/categories'),
    title: 'All Categories | Bazaario',
    description: 'Browse all shopping categories and discover products from local stores near you.',
    siteName: 'Bazaario',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'All Categories | Bazaario',
    description: 'Browse all shopping categories on Bazaario.',
  },
};

export default async function CategoriesPage() {
  const categories = (await fetchCategoriesForSeo())
    .filter((category) => category.slug && category.is_active !== false)
    .sort((a, b) => {
      const aParent = a.parent_id ? 1 : 0;
      const bParent = b.parent_id ? 1 : 0;
      if (aParent !== bParent) return aParent - bParent;
      return (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name);
    });

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-900 antialiased">
      <JsonLd
        data={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Categories', path: '/categories' },
        ])}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Bazaario Categories',
          numberOfItems: categories.length,
          itemListElement: categories.map((category, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: absoluteUrl(`/category/${category.slug}`),
            name: category.name,
          })),
        }}
      />

      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 text-xs font-semibold text-slate-500">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-emerald-700">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-slate-800">
              Categories
            </li>
          </ol>
        </nav>

        <header className="max-w-3xl">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-700">Shop by category</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
            All categories on Bazaario
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
            Explore groceries, electronics, fashion, medicines, rentals and more from local stores near you.
          </p>
        </header>

        {categories.length ? (
          <section aria-label="All shopping categories" className="mt-8">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/category/${category.slug}`}
                  className="group rounded-2xl border border-gray-200/80 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                      <Tag className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <ArrowRight
                      className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-600"
                      aria-hidden="true"
                    />
                  </div>
                  <h2 className="mt-4 text-base font-black text-slate-950 group-hover:text-emerald-800">
                    {category.name}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">
                    {cleanText(category.description) ||
                      `Shop ${category.name.toLowerCase()} from local stores near you.`}
                  </p>
                  {typeof category.product_count === 'number' ? (
                    <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
                      <Package className="h-3.5 w-3.5" aria-hidden="true" />
                      {category.product_count} product{category.product_count === 1 ? '' : 's'}
                    </p>
                  ) : null}
                </Link>
              ))}
            </div>
          </section>
        ) : (
          <section className="mt-8 rounded-3xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
            <Tag className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
            <h2 className="mt-4 text-xl font-black text-slate-900">Categories are being updated</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              Please explore deals or nearby local stores while we refresh the category list.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                href="/deals"
                className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
              >
                Today’s deals
              </Link>
              <Link
                href="/local"
                className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Nearby stores
              </Link>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
