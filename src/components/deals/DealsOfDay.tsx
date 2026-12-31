'use client';

import React, { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Flame, Package, ShoppingCart, Star, Store } from 'lucide-react';
import { useDeals } from '@/lib/hooks/useProducts';
import { useGeoParams } from '@/lib/location';
import { usePublicStorefront } from '@/lib/hooks/useStorefront';

export interface DealItem {
  id: string;
  name: string;
  storeName?: string;
  price: number;
  originalPrice?: number;
  discountPercentage: number;
  image?: string;
  rating?: number;
  tag?: string;
}

interface DealsOfDayProps {
  deals?: DealItem[];
  onSelectDeal?: (deal: DealItem) => void;
  onSeeAll?: () => void;
  className?: string;
}

export default function DealsOfDay({
  deals: propDeals,
  onSelectDeal,
  onSeeAll,
  className = '',
}: DealsOfDayProps) {
  const geo = useGeoParams();
  const { data: liveDealsData, isLoading, isError, error, refetch } = useDeals({ limit: 6, ...geo });
  const { data: storefront } = usePublicStorefront();
  const dealsConfig = storefront?.deals_config;

  const deals: DealItem[] = useMemo(() => {
    if (propDeals) return propDeals;
    return (liveDealsData ?? []).slice(0, 6).map((p) => {
      const originalPrice = p.original_price ? Number(p.original_price) : undefined;
      const discount =
        Number(p.discount_percentage) ||
        (originalPrice && originalPrice > p.price
          ? Math.round(((originalPrice - p.price) / originalPrice) * 100)
          : 0);
      return {
        id: p.id,
        name: p.name,
        storeName: p.shop_name || undefined,
        price: Number(p.price),
        originalPrice,
        discountPercentage: discount,
        image: p.images?.[0] || undefined,
        rating: Number(p.rating) > 0 ? Number(p.rating) : undefined,
        tag: p.tag || undefined,
      };
    });
  }, [propDeals, liveDealsData]);

  return (
    <section
      aria-label="Deals of the Day"
      className={`w-full rounded-3xl bg-gradient-to-br from-[#064e3b] via-[#065f46] to-[#047857] p-5 sm:p-7 text-white shadow-lg ${className}`}
    >
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <Flame className="w-3.5 h-3.5" />
            {dealsConfig?.badge || 'Flash Neighborhood Deals'}
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight">
            {dealsConfig?.title || 'Deals of the Day'}
          </h2>
          <p className="text-xs text-emerald-100/80">
            {dealsConfig?.subtitle || 'Limited-time offers from local shops — direct from store inventory.'}
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="flex items-center gap-2 rounded-2xl bg-black/25 px-3.5 py-2 border border-white/10">
            <span className="text-sm font-bold text-emerald-100">Live marketplace discounts</span>
          </div>

          {onSeeAll ? (
            <button
              type="button"
              onClick={onSeeAll}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-white text-[#064e3b] px-4 py-2 text-xs font-extrabold hover:bg-emerald-50 transition cursor-pointer"
            >
              <span>See all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <Link
              href="/deals"
              className="inline-flex items-center gap-1.5 rounded-2xl bg-white text-[#064e3b] px-4 py-2 text-xs font-extrabold hover:bg-emerald-50 transition"
            >
              <span>See all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      {isError && !propDeals ? (
        <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-8 text-center" role="alert">
          <p className="font-bold">Deals could not be loaded</p>
          <p className="mt-1 text-sm text-emerald-100">
            {error instanceof Error ? error.message : 'Please try again in a moment.'}
          </p>
          <button type="button" onClick={() => refetch()} className="mt-3 rounded-xl bg-white px-4 py-2 text-sm font-bold text-emerald-900">
            Try again
          </button>
        </div>
      ) : isLoading && !propDeals ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-label="Loading deals">
          {[1, 2, 3].map((item) => <div key={item} className="h-32 animate-pulse rounded-2xl bg-white/15" />)}
        </div>
      ) : deals.length === 0 ? (
        <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-8 text-center">
          <p className="font-bold">No discounted products available right now</p>
          <p className="mt-1 text-sm text-emerald-100">Check back after local shops add offers.</p>
        </div>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {deals.slice(0, 3).map((deal) => (
          <div
            key={deal.id}
            className="group bg-white text-slate-900 rounded-2xl p-3.5 flex gap-3.5 items-center shadow-sm hover:shadow-xl transition"
          >
            <Link
              href={`/product/${encodeURIComponent(deal.id)}`}
              className="relative w-24 h-24 rounded-xl overflow-hidden bg-slate-100 shrink-0"
            >
              {deal.image ? (
                <Image
                  src={deal.image}
                  alt={deal.name}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-slate-300">
                  <Package className="h-8 w-8" aria-hidden="true" />
                </div>
              )}
              {deal.discountPercentage > 0 && (
                <span className="absolute top-1.5 left-1.5 bg-rose-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded-md">
                  -{deal.discountPercentage}%
                </span>
              )}
            </Link>

            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center gap-1 text-[11px] text-slate-500">
                <Store className="w-3 h-3 text-emerald-600 shrink-0" />
                <span className="truncate">{deal.storeName}</span>
              </div>

              <Link
                href={`/product/${encodeURIComponent(deal.id)}`}
                className="block text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 hover:text-[#059669] leading-snug"
              >
                {deal.name}
              </Link>

              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-slate-900">
                  ₹{deal.price.toLocaleString('en-IN')}
                </span>
                {deal.originalPrice !== undefined && deal.originalPrice > deal.price && (
                  <span className="text-[11px] text-slate-400 line-through">
                    ₹{deal.originalPrice.toLocaleString('en-IN')}
                  </span>
                )}
                {deal.rating !== undefined && (
                  <span className="ml-auto inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-600">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {deal.rating.toFixed(1)}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onSelectDeal?.(deal)}
                className="w-full mt-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white py-1.5 text-[11px] font-bold transition cursor-pointer"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                Add Deal
              </button>
            </div>
          </div>
        ))}
      </div>
      )}
    </section>
  );
}
