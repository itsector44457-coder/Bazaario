'use client';

import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  SlidersHorizontal,
  Search,
  PackageSearch,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import TrendingProductCard, { TrendingProductItem } from './TrendingProductCard';
import { useProducts } from '@/lib/hooks/useProducts';
import { useWishlist, useToggleWishlist } from '@/lib/hooks/useWishlist';
import { useAuthStore } from '@/lib/store/authStore';

export const DEFAULT_TRENDING_PRODUCTS: TrendingProductItem[] = [
  {
    id: 'tp-1',
    name: 'Wireless ANC Headphones – 40h Battery',
    category: 'electronics',
    storeName: 'Sharma Electronics',
    storeDistance: '1.2 km',
    price: 2499,
    originalPrice: 3199,
    discountPercentage: '-22%',
    rating: 4.6,
    reviewsCount: 214,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
    isWishlisted: false,
  },
  {
    id: 'tp-2',
    name: 'Hand-Block Printed Pure Cotton Kurta',
    category: 'fashion',
    storeName: 'Libas Boutique',
    storeDistance: '0.8 km',
    price: 899,
    originalPrice: 1299,
    discountPercentage: '-31%',
    rating: 4.8,
    reviewsCount: 96,
    image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=80',
    isWishlisted: false,
  },
  {
    id: 'tp-3',
    name: 'Aged Royal Basmati Rice 5 kg',
    category: 'grocery',
    storeName: 'Gupta Kirana Store',
    storeDistance: '0.4 km',
    price: 549,
    originalPrice: 640,
    deliveryTag: '25 min',
    rating: 4.7,
    reviewsCount: 402,
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80',
    isWishlisted: false,
  },
];

interface TrendingProductsGridProps {
  products?: TrendingProductItem[];
  activeCategoryId?: string;
  searchQuery?: string;
  maxPrice?: number;
  minRating?: number;
  homeDelivery?: boolean;
  storePickup?: boolean;
  onAddToCart?: (product: TrendingProductItem) => void;
  onToggleWishlist?: (id: string) => void;
  className?: string;
}

type SortOption = 'popular' | 'price-low' | 'price-high' | 'rating' | 'discount';

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'popular', label: 'Most Popular' },
  { value: 'price-low', label: 'Price: Low to High' },
  { value: 'price-high', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'discount', label: 'Biggest Discount' },
];

export default function TrendingProductsGrid({
  products: propProducts,
  activeCategoryId = 'all',
  searchQuery = '',
  maxPrice,
  minRating,
  homeDelivery,
  storePickup,
  onAddToCart,
  onToggleWishlist,
  className = '',
}: TrendingProductsGridProps) {
  const [sortOption, setSortOption] = useState<SortOption>('popular');
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { data: wishlistData } = useWishlist();
  const toggleWishlistMutation = useToggleWishlist();

  const sortToBackend: Record<SortOption, 'rating' | 'price_asc' | 'price_desc' | 'discount'> = {
    popular: 'rating',
    'price-low': 'price_asc',
    'price-high': 'price_desc',
    rating: 'rating',
    discount: 'discount',
  };

  const { data: apiResult, isLoading } = useProducts({
    category: activeCategoryId && activeCategoryId !== 'all' ? activeCategoryId : undefined,
    q: searchQuery.trim() || undefined,
    max_price: maxPrice,
    min_rating: minRating,
    has_delivery: homeDelivery || undefined,
    has_pickup: storePickup || undefined,
    in_stock: true,
    sort: sortToBackend[sortOption],
    limit: 16,
  });

  const wishlistedIds = useMemo(
    () => new Set((wishlistData ?? []).map((p) => p.id)),
    [wishlistData]
  );

  const liveProducts: TrendingProductItem[] = useMemo(() => {
    if (propProducts) return propProducts;
    if (apiResult?.products && apiResult.products.length > 0) {
      return apiResult.products.map((p) => {
        const pct =
          p.discount_percentage ??
          (p.original_price && p.original_price > p.price
            ? Math.round(((p.original_price - p.price) / p.original_price) * 100)
            : 0);
        return {
          id: p.id,
          name: p.name,
          category: p.category_slug || p.category_name?.toLowerCase() || 'general',
          storeName: p.shop_name || 'Local Bazaario Store',
          storeDistance: p.store_distance || '1.2 km',
          price: Number(p.price),
          originalPrice: p.original_price ? Number(p.original_price) : undefined,
          discountPercentage: pct > 0 ? `-${pct}%` : undefined,
          deliveryTag: p.delivery_eta || undefined,
          rating: Number(p.rating) || 4.5,
          reviewsCount: Number(p.reviews_count) || 0,
          image:
            p.images?.[0] ||
            'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
          isWishlisted: wishlistedIds.has(p.id),
        };
      });
    }
    if (!isLoading && apiResult && apiResult.products.length === 0) {
      return [];
    }
    return DEFAULT_TRENDING_PRODUCTS;
  }, [propProducts, apiResult, isLoading, wishlistedIds]);

  const sortedProducts = useMemo(() => {
    if (apiResult?.products) return liveProducts;
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const filtered = liveProducts.filter((product) => {
      const categoryMatch =
        !activeCategoryId ||
        activeCategoryId === 'all' ||
        product.category?.toLowerCase() === activeCategoryId.toLowerCase();
      const searchMatch =
        !normalizedQuery ||
        [product.name, product.storeName, product.category ?? '']
          .join(' ')
          .toLowerCase()
          .includes(normalizedQuery);
      return categoryMatch && searchMatch;
    });
    return filtered;
  }, [apiResult?.products, liveProducts, activeCategoryId, searchQuery]);

  const handleToggleWishlist = (id: string) => {
    if (isAuthenticated && !id.startsWith('tp-')) {
      toggleWishlistMutation.mutate(id);
    }
    onToggleWishlist?.(id);
  };

  const hasFilters = Boolean((activeCategoryId && activeCategoryId !== 'all') || searchQuery.trim());

  return (
    <section aria-label="Trending products in your area" className={`w-full space-y-6 ${className}`}>
      {/* SECTION HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-600">
            <Sparkles size={14} />
            Local favourites
          </div>

          <h2 className="flex items-center gap-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Trending in your area
            <TrendingUp size={23} className="text-emerald-600" />
          </h2>

          <p className="text-sm text-slate-500">
            Discover live products from verified shops around you.
          </p>
        </div>

        {/* SORT */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:justify-start">
          <div className="flex items-center gap-2 text-slate-500">
            <SlidersHorizontal size={16} />
            <span className="text-xs font-bold">Sort by</span>
          </div>

          <div className="relative">
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as SortOption)}
              aria-label="Sort products"
              className="appearance-none cursor-pointer bg-transparent py-1 pl-2 pr-7 text-xs font-bold text-slate-900 outline-none"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-slate-500"
            />
          </div>
        </div>
      </div>

      {/* RESULT INFORMATION */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50">
            <PackageSearch size={16} className="text-emerald-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">
              {isLoading ? 'Loading products...' : `${sortedProducts.length} Products`}
            </p>
            <p className="text-[11px] text-slate-400">Available in your local area</p>
          </div>
        </div>

        {hasFilters && (
          <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <Search size={12} />
            Filters applied
          </div>
        )}
      </div>

      {/* PRODUCTS GRID */}
      {isLoading ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))] gap-3 sm:grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] sm:gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-72 rounded-[24px] border border-slate-200 bg-white animate-pulse p-4" />
          ))}
        </div>
      ) : sortedProducts.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))] gap-3 sm:grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] sm:gap-5">
          {sortedProducts.map((product) => (
            <TrendingProductCard
              key={product.id}
              product={product}
              onAddToCart={onAddToCart}
              onToggleWishlist={handleToggleWishlist}
            />
          ))}
        </div>
      ) : (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-12 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm">
            <PackageSearch size={30} className="text-slate-400" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No products found</h3>
          <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
            We couldn&apos;t find products matching your current search or category.
          </p>
        </div>
      )}
    </section>
  );
}
