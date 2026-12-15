'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Clock, Flame, ShoppingCart, Star, Store } from 'lucide-react';
import { useDeals } from '@/lib/hooks/useProducts';

export interface DealItem {
  id: string;
  name: string;
  storeName: string;
  price: number;
  originalPrice: number;
  discountPercentage: number;
  image: string;
  rating: number;
  tag?: string;
}

const FALLBACK_DEALS: DealItem[] = [
  {
    id: 'deal-1',
    name: 'Wireless ANC Headphones – 40h Battery',
    storeName: 'Sharma Electronics',
    price: 2499,
    originalPrice: 3199,
    discountPercentage: 22,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
    rating: 4.6,
    tag: 'Flash Sale',
  },
  {
    id: 'deal-2',
    name: 'Fit Pro AMOLED Smartwatch',
    storeName: 'Sharma Electronics',
    price: 3499,
    originalPrice: 4999,
    discountPercentage: 30,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
    rating: 4.5,
    tag: 'Best Seller',
  },
  {
    id: 'deal-3',
    name: 'Vitamin C + Niacinamide Brightening Kit',
    storeName: 'Casa Decor & Wellness',
    price: 749,
    originalPrice: 1149,
    discountPercentage: 35,
    image: 'https://images.unsplash.com/photo-1608248597359-5489f66456f9?auto=format&fit=crop&w=600&q=80',
    rating: 4.7,
    tag: 'Hot Deal',
  },
];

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
  const { data: liveDealsData } = useDeals({ limit: 6 });
  const [secondsLeft, setSecondsLeft] = useState(5 * 3600 + 24 * 60 + 18);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 6 * 3600));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const hours = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  const deals: DealItem[] = useMemo(() => {
    if (propDeals) return propDeals;
    if (liveDealsData && liveDealsData.length > 0) {
      return liveDealsData.slice(0, 6).map((p) => {
        const orig = Number(p.original_price || p.price);
        const pct =
          p.discount_percentage ??
          (orig > p.price ? Math.round(((orig - p.price) / orig) * 100) : 0);
        return {
          id: p.id,
          name: p.name,
          storeName: p.shop_name || 'Local Store',
          price: Number(p.price),
          originalPrice: orig,
          discountPercentage: pct,
          image:
            p.images?.[0] ||
            'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
          rating: Number(p.rating) || 4.6,
          tag: p.tag || 'Hot Deal',
        };
      });
    }
    return FALLBACK_DEALS;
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
            Flash Neighborhood Deals
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight">
            Deals of the Day
          </h2>
          <p className="text-xs text-emerald-100/80">
            Limited-time offers from local shops — direct from store inventory.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="flex items-center gap-2 rounded-2xl bg-black/25 px-3.5 py-2 border border-white/10">
            <Clock className="w-4 h-4 text-amber-300" />
            <span className="font-mono text-sm font-black tracking-wider">
              {hours}:{minutes}:{seconds}
            </span>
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

      {/* Horizontal deals strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {deals.slice(0, 3).map((deal) => (
          <div
            key={deal.id}
            className="group bg-white text-slate-900 rounded-2xl p-3.5 flex gap-3.5 items-center shadow-sm hover:shadow-xl transition"
          >
            <Link
              href={`/product?id=${encodeURIComponent(deal.id)}`}
              className="relative w-24 h-24 rounded-xl overflow-hidden bg-slate-100 shrink-0"
            >
              <Image
                src={deal.image}
                alt={deal.name}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-300"
              />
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
                href={`/product?id=${encodeURIComponent(deal.id)}`}
                className="block text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 hover:text-[#059669] leading-snug"
              >
                {deal.name}
              </Link>

              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-slate-900">
                  ₹{deal.price.toLocaleString('en-IN')}
                </span>
                {deal.originalPrice > deal.price && (
                  <span className="text-[11px] text-slate-400 line-through">
                    ₹{deal.originalPrice.toLocaleString('en-IN')}
                  </span>
                )}
                <span className="ml-auto inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-600">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {deal.rating.toFixed(1)}
                </span>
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
    </section>
  );
}
