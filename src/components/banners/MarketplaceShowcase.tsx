'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Heart, Package, ShieldCheck, ShoppingBag, Sparkles, Star, Truck } from 'lucide-react';
import { useCategories } from '@/lib/hooks/useCategories';
import { useShowcaseProducts } from '@/lib/hooks/useStorefront';
import { useGeoParams } from '@/lib/location';
import { useWishlist, useToggleWishlist } from '@/lib/hooks/useWishlist';
import { useAuthStore } from '@/lib/store/authStore';
import type { Product } from '@/lib/api/types';

interface ShowcaseProduct {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  rating?: number;
  reviews?: number;
  image?: string;
  badge?: string;
  category: string;
  isWishlisted: boolean;
}

interface MarketplaceShowcaseProps {
  onExplore?: () => void;
  className?: string;
}

function toShowcaseProduct(product: Product, wishlistedIds: Set<string>): ShowcaseProduct {
  const discount =
    Number(product.discount_percentage) ||
    (product.original_price && product.original_price > product.price
      ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
      : 0);

  return {
    id: product.id,
    name: product.name,
    price: Number(product.price),
    originalPrice: product.original_price ? Number(product.original_price) : undefined,
    rating: Number(product.rating) > 0 ? Number(product.rating) : undefined,
    reviews: Number(product.reviews_count) > 0 ? Number(product.reviews_count) : undefined,
    image: product.images?.[0] || undefined,
    badge: discount > 0 ? `${discount}% off` : product.tag || undefined,
    category: product.category_name || product.category_slug || '',
    isWishlisted: wishlistedIds.has(product.id),
  };
}

function ProductCard({
  product,
  onToggleWishlist,
}: {
  product: ShowcaseProduct;
  onToggleWishlist: (id: string) => void;
}) {
  return (
    <article className="group min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-950/10">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-slate-300">
            <Package size={36} aria-hidden="true" />
          </div>
        )}
        {product.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800">
            {product.badge}
          </span>
        )}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={product.isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={product.isWishlisted}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/90 text-slate-500 shadow-sm backdrop-blur transition hover:text-rose-500"
        >
          <Heart size={17} className={product.isWishlisted ? 'fill-rose-500 text-rose-500' : ''} />
        </button>
      </div>

      <div className="p-3.5 sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="truncate text-[10px] font-bold uppercase tracking-wider text-emerald-700">
            {product.category}
          </span>
          {product.rating !== undefined && (
            <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-700">
              <Star size={13} className="fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
              {product.reviews !== undefined && (
                <span className="font-normal text-slate-400">({product.reviews})</span>
              )}
            </span>
          )}
        </div>
        <Link
          href={`/product/${encodeURIComponent(product.id)}`}
          className="block truncate text-sm font-bold text-slate-900 hover:text-emerald-700"
        >
          {product.name}
        </Link>
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-base font-extrabold text-slate-950">
              ₹{product.price.toLocaleString('en-IN')}
            </span>
            {product.originalPrice !== undefined && product.originalPrice > product.price && (
              <span className="ml-1.5 text-xs text-slate-400 line-through">
                ₹{product.originalPrice.toLocaleString('en-IN')}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function MarketplaceShowcase({ onExplore, className = '' }: MarketplaceShowcaseProps) {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const { data: apiCategories } = useCategories();
  const geo = useGeoParams();
  const { data: showcaseData, isLoading, isError, error, refetch } = useShowcaseProducts({
    category: activeCategory === 'all' ? undefined : activeCategory,
    limit: 5,
    ...geo,
  });
  const { data: wishlist } = useWishlist();
  const toggleWishlist = useToggleWishlist();

  const showcase = showcaseData?.showcase;
  const categories = useMemo(() => {
    const base = [{ id: 'all', label: 'All picks' }];
    if (apiCategories && apiCategories.length > 0) {
      return [
        ...base,
        ...apiCategories.slice(0, 5).map((c) => ({ id: c.slug || c.id, label: c.name })),
      ];
    }
    return base;
  }, [apiCategories]);

  const wishlistedIds = useMemo(
    () => new Set((wishlist ?? []).map((product) => product.id)),
    [wishlist]
  );
  const products = useMemo(
    () => (showcaseData?.products ?? []).map((product) => toShowcaseProduct(product, wishlistedIds)),
    [showcaseData?.products, wishlistedIds]
  );

  const handleToggleWishlist = (id: string) => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    toggleWishlist.mutate(id);
  };

  const ctaUrl = showcase?.cta_url?.trim() || '/local';

  return (
    <section
      aria-label="Marketplace highlights"
      className={`overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm ${className}`}
    >
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900 px-5 py-8 text-white sm:px-8 sm:py-10 lg:flex lg:items-end lg:justify-between lg:gap-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-28 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl"
        />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">
            <Sparkles size={13} />
            {showcase?.badge || 'The Bazaario edit'}
          </span>
          <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight sm:text-4xl">
            {showcase?.title_line_1 || 'Your marketplace,'}
            <span className="block bg-gradient-to-r from-emerald-300 to-sky-300 bg-clip-text text-transparent">
              {showcase?.title_line_2 || 'made local.'}
            </span>
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
            {showcase?.description ||
              'Discover standout finds from neighborhood shops and bring more of your city home.'}
          </p>
        </div>

        <Link
          href={ctaUrl}
          onClick={onExplore}
          className="relative mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-400 lg:mt-0"
        >
          <ShoppingBag size={17} />
          {showcase?.cta_label || 'Explore the marketplace'}
          <ArrowRight size={17} />
        </Link>
      </div>

      <div className="p-4 sm:p-6 lg:p-7">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              From local shops
            </p>
            <h3 className="mt-1 text-xl font-extrabold tracking-tight text-slate-950">
              Products from the marketplace
            </h3>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {categories.map((category) => {
              const isActive = activeCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setActiveCategory(category.id)}
                  aria-pressed={isActive}
                  className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                    isActive
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-800'
                  }`}
                >
                  {category.label}
                </button>
              );
            })}
          </div>
        </div>

        {isError ? (
          <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-8 text-center" role="alert">
            <p className="font-bold text-slate-900">Could not load marketplace products</p>
            <p className="mt-1 text-sm text-slate-600">
              {error instanceof Error ? error.message : 'Please try again in a moment.'}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-3 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white"
            >
              Try again
            </button>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5" aria-label="Loading products">
            {[1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="aspect-[4/5] animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} onToggleWishlist={handleToggleWishlist} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center">
            <p className="font-bold text-slate-900">No products in this showcase yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Browse another category or check back later.
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-emerald-600" />
              Shop with confidence
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck size={15} className="text-emerald-600" />
              Local delivery options
            </span>
          </div>
          <Link
            href="/local"
            onClick={onExplore}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 transition hover:text-emerald-900"
          >
            View all made local finds
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
