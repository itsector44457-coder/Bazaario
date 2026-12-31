'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
} from 'lucide-react';
import { useCategories } from '@/lib/hooks/useCategories';
import { useShowcaseProducts } from '@/lib/hooks/useStorefront';
import { useShops } from '@/lib/hooks/useShops';
import { formatDistanceKm, useGeoParams } from '@/lib/location';
import LocationScopeTabs from '@/components/location/LocationScopeTabs';
import { useWishlist, useToggleWishlist } from '@/lib/hooks/useWishlist';
import { useAuthStore } from '@/lib/store/authStore';
import TrendingProductCard, { TrendingProductItem } from '@/components/products/TrendingProductCard';
import MobileGridSwitcher, {
  getMobileGridClass,
  useMobileGridCols,
} from '@/components/products/MobileGridSwitcher';
import ShopCard, { ShopItem } from '@/components/shops/ShopCard';

interface LocalMarketplaceViewProps {
  onAddToCart?: (product: TrendingProductItem) => void;
}

export default function LocalMarketplaceView({ onAddToCart }: LocalMarketplaceViewProps) {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [mobileCols, setMobileCols] = useMobileGridCols(2);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { data: apiCategories } = useCategories();
  const geo = useGeoParams();
  const { data: showcaseData, isLoading, isError, error, refetch } = useShowcaseProducts({
    category: activeCategory === 'all' ? undefined : activeCategory,
    limit: 24,
    ...geo,
  });
  const { data: shopsData, isLoading: shopsLoading } = useShops({ limit: 8, ...geo });
  const { data: wishlist } = useWishlist();
  const toggleWishlist = useToggleWishlist();

  const showcase = showcaseData?.showcase;
  const wishlistedIds = useMemo(
    () => new Set((wishlist ?? []).map((product) => product.id)),
    [wishlist]
  );

  const products: TrendingProductItem[] = useMemo(
    () =>
      (showcaseData?.products ?? []).map((p) => {
        const pct =
          Number(p.discount_percentage) ||
          (p.original_price && p.original_price > p.price
            ? Math.round(((p.original_price - p.price) / p.original_price) * 100)
            : 0);
        return {
          id: p.id,
          name: p.name,
          category: p.category_slug || p.category_name?.toLowerCase() || 'general',
          shopId: p.shop_id,
          storeName: p.shop_name || '',
          storeDistance: formatDistanceKm(p.distance_km) || p.store_distance || '',
          price: Number(p.price),
          originalPrice: p.original_price ? Number(p.original_price) : undefined,
          discountPercentage: pct > 0 ? `-${pct}%` : undefined,
          deliveryTag: p.tag || p.delivery_eta || undefined,
          rating: Number(p.rating),
          reviewsCount: Number(p.reviews_count) || 0,
          image: p.images?.[0] || '',
          isWishlisted: wishlistedIds.has(p.id),
        };
      }),
    [showcaseData?.products, wishlistedIds]
  );

  const shops: ShopItem[] = useMemo(
    () =>
      (shopsData?.shops ?? []).map((s) => ({
        id: s.id,
        name: s.name,
        category: s.category_name || '',
        distance: formatDistanceKm(s.distance_km) || s.city || s.distance_label || undefined,
        deliveryTime: s.has_delivery ? 'Same-day delivery' : 'Store pickup',
        rating: Number(s.rating) > 0 ? Number(s.rating) : undefined,
        productsCount: Number(s.products_count) || 0,
        isOpen: true,
        verified: s.status === 'approved',
        image: s.photo_url || undefined,
      })),
    [shopsData?.shops]
  );

  const categories = useMemo(
    () => [
      { id: 'all', label: 'All picks' },
      ...(apiCategories ?? []).map((c) => ({ id: c.slug || c.id, label: c.name })),
    ],
    [apiCategories]
  );

  const handleToggleWishlist = (id: string) => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    toggleWishlist.mutate(id);
  };

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-6 pb-24 md:pb-12 space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900 px-6 py-10 text-white shadow-xl sm:px-10 sm:py-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-24 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full bg-sky-400/15 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-200">
              <Sparkles size={13} />
              {showcase?.badge || 'The Bazaario edit'}
            </span>
            <h1 className="text-3xl sm:text-5xl font-black leading-tight tracking-tight">
              {showcase?.title_line_1 || 'Your marketplace,'}
              <span className="block bg-gradient-to-r from-emerald-300 to-sky-300 bg-clip-text text-transparent">
                {showcase?.title_line_2 || 'made local.'}
              </span>
            </h1>
            <p className="max-w-xl text-sm sm:text-base leading-relaxed text-slate-300">
              {showcase?.description ||
                'Discover standout finds from neighborhood shops and bring more of your city home.'}
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-emerald-100/90">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-emerald-400" />
                Verified local shops
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck size={15} className="text-emerald-400" />
                Home delivery &amp; pickup
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={15} className="text-emerald-400" />
                Curated by Bazaario
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/deals"
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-xs sm:text-sm font-extrabold text-white shadow-lg transition hover:bg-emerald-400"
            >
              <ShoppingBag size={16} />
              View Deals
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/search"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-xs sm:text-sm font-bold text-white transition hover:bg-white/20"
            >
              Browse All
            </Link>
          </div>
        </div>
      </section>

      <LocationScopeTabs />

      {/* Curated Products Section */}
      <section className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              {showcase?.mode === 'curated' ? 'Handpicked by Bazaario' : 'Featured local picks'}
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900">
              Local Marketplace Finds ({products.length})
            </h2>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {categories.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                      isActive
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-800'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
            <MobileGridSwitcher cols={mobileCols} onChange={setMobileCols} />
          </div>
        </div>

        {isError ? (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">
            <p>{error instanceof Error ? error.message : 'Could not load featured products.'}</p>
            <button type="button" onClick={() => refetch()} className="mt-2 font-bold underline">
              Try again
            </button>
          </div>
        ) : isLoading ? (
          <div className={getMobileGridClass(mobileCols, 'trending')}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className={getMobileGridClass(mobileCols, 'trending')}>
            {products.map((product) => (
              <TrendingProductCard
                key={product.id}
                product={product}
                mobileCols={mobileCols}
                onAddToCart={onAddToCart}
                onToggleWishlist={handleToggleWishlist}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white py-16 text-center text-slate-500">
            <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-bold text-slate-700">No featured products in this category yet</p>
            <p className="mt-1 text-xs">Check back soon or explore all marketplace listings.</p>
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              Show all picks
            </button>
          </div>
        )}
      </section>

      {/* Local Shops Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              <Store size={13} />
              Neighbourhood sellers
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900">
              Verified Local Shops
            </h2>
          </div>
          <Link
            href="/search?q=shops"
            className="text-xs font-extrabold text-emerald-700 hover:underline inline-flex items-center gap-1"
          >
            See all shops <ArrowRight size={14} />
          </Link>
        </div>

        {shopsLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-56 animate-pulse rounded-3xl bg-slate-200/70" />
            ))}
          </div>
        ) : shops.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {shops.map((shop) => (
              <ShopCard
                key={shop.id}
                shop={shop}
                onClick={(s) => router.push(`/shop/${encodeURIComponent(s.id)}`)}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No local shops available right now.
          </p>
        )}
      </section>
    </div>
  );
}
