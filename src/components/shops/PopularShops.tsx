'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import ShopCard, { ShopItem } from './ShopCard';
import { useShops } from '@/lib/hooks/useShops';
import { formatDistanceKm, useGeoParams } from '@/lib/location';

interface PopularShopsProps {
  shops?: ShopItem[];
  onSelectShop?: (shop: ShopItem) => void;
  onViewAllShops?: () => void;
  className?: string;
}

export default function PopularShops({
  shops: propShops,
  onSelectShop,
  onViewAllShops,
  className = '',
}: PopularShopsProps) {
  const geo = useGeoParams();
  const { data: shopsData, isLoading, isError, error, refetch } = useShops({ limit: 6, ...geo });

  const shops: ShopItem[] = useMemo(() => {
    if (propShops) return propShops;
    if (shopsData?.shops && shopsData.shops.length > 0) {
      return shopsData.shops.slice(0, 6).map((s) => ({
        id: s.id,
        name: s.name,
        category: s.category_name || '',
        distance: formatDistanceKm(s.distance_km) || s.city || s.distance_label || '',
        rating: s.rating === undefined ? undefined : Number(s.rating),
        deliveryTime: s.has_delivery ? 'Delivery available' : s.has_pickup ? 'Pickup available' : '',
        productsCount:
          s.products_count === undefined ? undefined : Number(s.products_count),
        openTimeText: s.open_time ? `Open ${s.open_time.slice(0, 5)}` : undefined,
        image: s.photo_url || '',
        verified: s.status === 'approved',
      }));
    }
    return [];
  }, [propShops, shopsData]);

  return (
    <section className={`w-full space-y-4 ${className}`} aria-label="Popular Shops">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
            Popular shops near you
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Explore products from local shops
          </p>
        </div>

        {onViewAllShops ? (
          <button
            type="button"
            onClick={onViewAllShops}
            className="text-xs sm:text-sm font-bold text-[#059669] hover:text-[#047857] transition cursor-pointer"
          >
            View all shops
          </button>
        ) : (
          <Link
            href="/search?q=shops"
            className="text-xs sm:text-sm font-bold text-[#059669] hover:text-[#047857] transition"
          >
            View all shops
          </Link>
        )}
      </div>

      {!propShops && isError ? (
        <div className="rounded-3xl border border-red-100 bg-red-50/60 px-5 py-10 text-center" role="alert">
          <h3 className="font-bold text-slate-900">Could not load shops</h3>
          <p className="mt-1 text-sm text-slate-600">
            {error instanceof Error ? error.message : 'Please try again in a moment.'}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
          >
            Try again
          </button>
        </div>
      ) : !propShops && isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-3xl border border-gray-200 bg-white animate-pulse" />
          ))}
        </div>
      ) : shops.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gray-200 bg-white px-5 py-10 text-center">
          <h3 className="font-bold text-slate-900">No shops available yet</h3>
          <p className="mt-1 text-sm text-slate-500">New local shops will appear here after approval.</p>
        </div>
      ) : (
        <>
          {/* Mobile: horizontal swipeable cards */}
          <div className="md:hidden flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 -mx-1 px-1">
            {shops.map((shop) => (
              <div key={shop.id} className="snap-center shrink-0 w-[82%]">
                <ShopCard shop={shop} onClick={onSelectShop} />
              </div>
            ))}
          </div>
          {/* Desktop/tablet: grid */}
          <div className="hidden md:grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
            {shops.map((shop) => (
              <ShopCard key={shop.id} shop={shop} onClick={onSelectShop} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export { default as ShopCard } from './ShopCard';
