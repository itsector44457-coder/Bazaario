'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  TrendingUp,
  SlidersHorizontal,
  Search,
  PackageSearch,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import TrendingProductCard, { TrendingProductItem } from './TrendingProductCard';
import MobileGridSwitcher, {
  getMobileGridClass,
  useMobileGridCols,
} from './MobileGridSwitcher';
import { useProducts } from '@/lib/hooks/useProducts';
import { formatDistanceKm, useGeoParams } from '@/lib/location';
import { useWishlist, useToggleWishlist } from '@/lib/hooks/useWishlist';
import { useAuthStore } from '@/lib/store/authStore';
import { useMarketplaceCart } from '@/lib/hooks/useCart';

interface TrendingProductsGridProps {
  products?: TrendingProductItem[];
  activeCategoryId?: string;
  searchQuery?: string;
  brands?: string[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  dealsOnly?: boolean;
  inStockOnly?: boolean;
  openNow?: boolean;
  homeDelivery?: boolean;
  storePickup?: boolean;
  cod?: boolean;
  verifiedOnly?: boolean;
  activeFilterCount?: number;
  onOpenFilters?: () => void;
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
  brands,
  minPrice,
  maxPrice,
  minRating,
  dealsOnly,
  inStockOnly,
  openNow,
  homeDelivery,
  storePickup,
  cod,
  verifiedOnly,
  activeFilterCount = 0,
  onOpenFilters,
  onAddToCart,
  onToggleWishlist,
  className = '',
}: TrendingProductsGridProps) {
  const [sortOption, setSortOption] = useState<SortOption>('popular');
  const [cartFeedback, setCartFeedback] = useState<string | null>(null);
  const [mobileCols, setMobileCols] = useMobileGridCols(2);
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { data: wishlistData } = useWishlist();
  const toggleWishlistMutation = useToggleWishlist();
  const cart = useMarketplaceCart();

  const sortToBackend: Record<SortOption, 'rating' | 'price_asc' | 'price_desc' | 'discount'> = {
    popular: 'rating',
    'price-low': 'price_asc',
    'price-high': 'price_desc',
    rating: 'rating',
    discount: 'discount',
  };

  const geo = useGeoParams();
  const { data: apiResult, isLoading, isError, error, refetch } = useProducts({
    category: activeCategoryId && activeCategoryId !== 'all' ? activeCategoryId : undefined,
    q: searchQuery.trim() || undefined,
    brand: brands && brands.length > 0 ? brands.join(',') : undefined,
    min_price: minPrice,
    max_price: maxPrice,
    min_rating: minRating && minRating > 0 ? minRating : undefined,
    deals_only: dealsOnly || undefined,
    in_stock: inStockOnly || undefined,
    open_now: openNow || undefined,
    has_delivery: homeDelivery || undefined,
    has_pickup: storePickup || undefined,
    cod: cod || undefined,
    verified_only: verifiedOnly || undefined,
    sort: sortToBackend[sortOption],
    limit: 24,
    ...geo,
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
          shopId: p.shop_id,
          storeName: p.shop_name || '',
          storeDistance: formatDistanceKm(p.distance_km) || p.store_distance || '',
          price: Number(p.price),
          originalPrice: p.original_price ? Number(p.original_price) : undefined,
          discountPercentage: pct > 0 ? `-${pct}%` : undefined,
          deliveryTag: p.delivery_eta || undefined,
          rating: Number(p.rating),
          reviewsCount: Number(p.reviews_count) || 0,
          image: p.images?.[0] || '',
          isWishlisted: wishlistedIds.has(p.id),
        };
      });
    }
    return [];
  }, [propProducts, apiResult, wishlistedIds]);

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
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    toggleWishlistMutation.mutate(id);
    onToggleWishlist?.(id);
  };

  const handleAddToCart = async (product: TrendingProductItem) => {
    setCartFeedback(null);
    try {
      await cart.addItem({
        product_id: product.id,
        name: product.name,
        price: product.price,
        original_price: product.originalPrice,
        image: product.image,
        shop_name: product.storeName,
        shop_id: product.shopId,
      });
      setCartFeedback(`${product.name} added to cart.`);
    } catch (err) {
      setCartFeedback(err instanceof Error ? err.message : 'Could not add this product to your cart.');
    }
  };

  const hasFilters = Boolean(
    activeFilterCount > 0 ||
    (activeCategoryId && activeCategoryId !== 'all') ||
    searchQuery.trim()
  );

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

        {/* MOBILE FILTER + SORT */}
        <div className="flex items-center gap-2">
          {onOpenFilters && (
            <button
              type="button"
              onClick={onOpenFilters}
              className="flex lg:hidden items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-xs font-bold text-slate-800 shadow-sm hover:bg-slate-50 transition cursor-pointer shrink-0"
            >
              <SlidersHorizontal size={15} className="text-emerald-600" />
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>
          )}
          <div className="flex flex-1 sm:flex-initial items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm sm:justify-start">
            <div className="flex items-center gap-1.5 text-slate-500">
              <span className="text-xs font-bold whitespace-nowrap">Sort by</span>
            </div>

            <div className="relative">
              <select
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value as SortOption)}
                aria-label="Sort products"
                className="appearance-none cursor-pointer bg-transparent py-1 pl-1 pr-6 text-xs font-bold text-slate-900 outline-none"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="pointer-events-none absolute right-0.5 top-1/2 -translate-y-1/2 text-slate-500"
              />
            </div>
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
              {isLoading && !propProducts
                ? 'Loading products...'
                : isError && !propProducts
                  ? 'Products unavailable'
                  : `${sortedProducts.length} Products`}
            </p>
            <p className="text-[11px] text-slate-400">Available in your local area</p>
          </div>
        </div>

        {/* RESULT COUNT + MOBILE GRID SWITCHER */}
        <div className="flex items-center gap-2">
          <MobileGridSwitcher cols={mobileCols} onChange={setMobileCols} />
          {hasFilters && (
            <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
              <Search size={12} />
              Filters applied
            </div>
          )}
        </div>
      </div>

      {cartFeedback && (
        <p className="text-sm font-medium text-emerald-700" role="status" aria-live="polite">
          {cartFeedback}
        </p>
      )}

      {/* PRODUCTS GRID */}
      {!propProducts && isError ? (
        <div className="flex min-h-[240px] flex-col items-center justify-center rounded-3xl border border-red-100 bg-red-50/60 px-5 py-10 text-center" role="alert">
          <h3 className="text-lg font-bold text-slate-900">Could not load products</h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
            {error instanceof Error ? error.message : 'Please try again in a moment.'}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-800"
          >
            Try again
          </button>
        </div>
      ) : !propProducts && isLoading ? (
        <div className={getMobileGridClass(mobileCols, 'trending')}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className={`${mobileCols === 4 ? 'h-28 sm:h-72 rounded-xl sm:rounded-[24px]' : mobileCols === 3 ? 'h-40 sm:h-72 rounded-2xl sm:rounded-[24px]' : 'h-60 sm:h-72 rounded-[20px] sm:rounded-[24px]'} border border-slate-200 bg-white animate-pulse p-2 sm:p-4`}
            />
          ))}
        </div>
      ) : sortedProducts.length > 0 ? (
        <div className={getMobileGridClass(mobileCols, 'trending')}>
          {sortedProducts.map((product) => (
            <TrendingProductCard
              key={product.id}
              product={product}
              mobileCols={mobileCols}
              onAddToCart={onAddToCart ?? handleAddToCart}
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
