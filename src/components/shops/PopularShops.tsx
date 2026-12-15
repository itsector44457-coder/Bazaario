'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import ShopCard, { ShopItem } from './ShopCard';
import { useShops } from '@/lib/hooks/useShops';

export const DEFAULT_POPULAR_SHOPS: ShopItem[] = [
  {
    id: 'shop-1',
    name: 'Gupta Kirana Store',
    category: 'Grocery & Staples',
    distance: '0.4 km',
    rating: 4.7,
    deliveryTime: '25 min',
    productsCount: 640,
    isOpen: true,
    image: 'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=600&q=80',
    verified: true,
  },
  {
    id: 'shop-2',
    name: 'Libas Boutique',
    category: 'Fashion & Ethnic Wear',
    distance: '0.8 km',
    rating: 4.8,
    deliveryTime: '40 min',
    productsCount: 312,
    isOpen: true,
    image: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=600&q=80',
    verified: true,
  },
  {
    id: 'shop-3',
    name: 'Sharma Electronics',
    category: 'Mobiles & Electronics',
    distance: '1.2 km',
    rating: 4.6,
    deliveryTime: '45 min',
    productsCount: 185,
    isOpen: true,
    image: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=600&q=80',
    verified: true,
  },
];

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
  const { data: shopsData, isLoading } = useShops({ limit: 6 });

  const shops: ShopItem[] = useMemo(() => {
    if (propShops) return propShops;
    if (shopsData?.shops && shopsData.shops.length > 0) {
      return shopsData.shops.slice(0, 6).map((s) => ({
        id: s.id,
        name: s.name,
        category: s.category_name || 'Local Store',
        distance: s.distance_label || '1.2 km',
        rating: Number(s.rating) || 4.7,
        deliveryTime: s.has_delivery ? '35 min' : 'Pickup only',
        productsCount: Number(s.products_count) || 12,
        isOpen: true,
        openTimeText: s.open_time ? `Open ${s.open_time.slice(0, 5)}` : undefined,
        image:
          s.photo_url ||
          'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=600&q=80',
        verified: s.status === 'approved',
      }));
    }
    return DEFAULT_POPULAR_SHOPS;
  }, [propShops, shopsData]);

  return (
    <section className={`w-full space-y-4 ${className}`} aria-label="Popular Shops">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
            Popular shops near you
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Verified by Bazaario • within 3 km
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

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-3xl border border-gray-200 bg-white animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
          {shops.map((shop) => (
            <ShopCard key={shop.id} shop={shop} onClick={onSelectShop} />
          ))}
        </div>
      )}
    </section>
  );
}

export { default as ShopCard } from './ShopCard';
