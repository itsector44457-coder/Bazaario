'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import SearchBreadcrumb from './SearchBreadcrumb';
import SearchResultsHeader, { SearchTabType, SortOptionType } from './SearchResultsHeader';
import ActiveFiltersBar, { ActiveFilterItem } from './ActiveFiltersBar';
import SearchFilterSidebar, { EMPTY_SEARCH_FILTERS, SearchFilterState } from './SearchFilterSidebar';
import SearchProductCard, { SearchProductItem } from './SearchProductCard';
import MobileGridSwitcher, {
  getMobileGridClass,
  useMobileGridCols,
} from '../products/MobileGridSwitcher';
import TopShopBanner from './TopShopBanner';
import SearchPagination from './SearchPagination';
import ShopCard, { ShopItem } from '../shops/ShopCard';
import { useSearch } from '@/lib/hooks/useSearch';
import { useShops } from '@/lib/hooks/useShops';

interface SearchResultsViewProps {
  searchQuery?: string;
  initialCategory?: string;
  onAddToCart?: (product: SearchProductItem) => void;
  onVisitShop?: (shopId: string) => void;
  className?: string;
}

export default function SearchResultsView({
  searchQuery = '',
  initialCategory = '',
  onAddToCart,
  onVisitShop,
  className = '',
}: SearchResultsViewProps) {
  const [activeTab, setActiveTab] = useState<SearchTabType>(
    searchQuery.toLowerCase() === 'shops' ? 'shops' : 'products'
  );
  const [sortOption, setSortOption] = useState<SortOptionType>('relevance');
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileCols, setMobileCols] = useMobileGridCols(2);

  const [filters, setFilters] = useState<SearchFilterState>({
    ...EMPTY_SEARCH_FILTERS,
    category: initialCategory || 'all',
  });

  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      category: initialCategory || 'all',
    }));
    setCurrentPage(1);
  }, [initialCategory, searchQuery]);

  const sortMap: Record<SortOptionType, 'relevance' | 'price_asc' | 'price_desc' | 'rating'> = {
    relevance: 'relevance',
    'price-low': 'price_asc',
    'price-high': 'price_desc',
    rating: 'rating',
    distance: 'relevance',
  };

  const minRating =
    filters.rating === '4plus' ? 4 : filters.rating === '3plus' ? 3 : undefined;

  const { data: searchData, isLoading: productsLoading } = useSearch({
    q: searchQuery,
    category: filters.category && filters.category !== 'all' ? filters.category : undefined,
    brand: filters.brands.length > 0 ? filters.brands.join(',') : undefined,
    min_price: filters.minPrice,
    max_price: filters.maxPrice,
    min_rating: minRating,
    deals_only: filters.dealsOnly || undefined,
    in_stock: filters.inStockOnly || undefined,
    has_delivery: filters.fulfilment.homeDelivery || undefined,
    has_pickup: filters.fulfilment.storePickup || undefined,
    cod: filters.fulfilment.cashOnDelivery || undefined,
    open_now: filters.fulfilment.openNow || undefined,
    verified_only: filters.fulfilment.verifiedOnly || undefined,
    sort: sortMap[sortOption] ?? 'relevance',
    page: currentPage,
    limit: 24,
  });

  const { data: shopsData, isLoading: shopsLoading } = useShops({
    q: searchQuery && !['shops', 'nearby', 'all', 'deals'].includes(searchQuery.toLowerCase())
      ? searchQuery
      : undefined,
    limit: 12,
  });

  const products: SearchProductItem[] = useMemo(() => {
    return (searchData?.results ?? []).map((p) => {
      const orig = p.original_price ? Number(p.original_price) : undefined;
      const pct =
        p.discount_percentage ??
        (orig && orig > p.price ? Math.round(((orig - p.price) / orig) * 100) : 0);

      let badge: SearchProductItem['badge'];
      if (pct > 0) badge = { text: `-${pct}%`, variant: 'discount' };
      else if (p.tag) badge = { text: p.tag, variant: 'bestseller' };
      else if (p.stock_count > 0 && p.stock_count <= 3) {
        badge = { text: `Only ${p.stock_count} left`, variant: 'stock' };
      }

      return {
        id: p.id,
        name: p.name,
        storeName: p.shop_name || '',
        storeDistance: p.store_distance || undefined,
        price: Number(p.price),
        originalPrice: orig,
        discountPercentage: pct > 0 ? `-${pct}%` : undefined,
        badge,
        rating: Number(p.rating) > 0 ? Number(p.rating) : undefined,
        reviewsCount: Number(p.reviews_count) || 0,
        image: p.images?.[0] || undefined,
        bgColor: '#edf5f0',
      };
    });
  }, [searchData]);

  const shops: ShopItem[] = useMemo(() => {
    return (shopsData?.shops ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category_name || '',
      distance: s.distance_label || undefined,
      deliveryTime: s.has_delivery ? 'Same-day delivery' : 'Pickup only',
      rating: Number(s.rating) > 0 ? Number(s.rating) : undefined,
      productsCount: Number(s.products_count) || 0,
      isOpen: true,
      verified: s.status === 'approved',
      image: s.photo_url || undefined,
    }));
  }, [shopsData]);

  const activeFilters: ActiveFilterItem[] = useMemo(() => {
    const list: ActiveFilterItem[] = [];
    if (filters.category && filters.category !== 'all') {
      list.push({ id: 'category', label: `Category: ${filters.category}` });
    }
    for (const brand of filters.brands) {
      list.push({ id: `brand:${brand}`, label: `Brand: ${brand}` });
    }
    if (filters.minPrice !== undefined) {
      list.push({ id: 'minPrice', label: `From ₹${filters.minPrice}` });
    }
    if (filters.maxPrice !== undefined) {
      list.push({ id: 'maxPrice', label: `Under ₹${filters.maxPrice}` });
    }
    if (filters.rating && filters.rating !== 'any') {
      list.push({
        id: 'rating',
        label: filters.rating === '4plus' ? '4★ & above' : '3★ & above',
      });
    }
    if (filters.dealsOnly) list.push({ id: 'dealsOnly', label: 'Deals only' });
    if (filters.inStockOnly) list.push({ id: 'inStockOnly', label: 'In stock' });
    if (filters.fulfilment.homeDelivery) list.push({ id: 'homeDelivery', label: 'Home delivery' });
    if (filters.fulfilment.storePickup) list.push({ id: 'storePickup', label: 'Store pickup' });
    if (filters.fulfilment.cashOnDelivery) list.push({ id: 'cashOnDelivery', label: 'Cash on delivery' });
    if (filters.fulfilment.openNow) list.push({ id: 'openNow', label: 'Open now' });
    if (filters.fulfilment.verifiedOnly) list.push({ id: 'verifiedOnly', label: 'Verified shops' });
    return list;
  }, [filters]);

  const handleRemoveFilter = (filterId: string) => {
    setFilters((prev) => {
      if (filterId.startsWith('brand:')) {
        const brandName = filterId.slice(6);
        return { ...prev, brands: prev.brands.filter((b) => b !== brandName) };
      }
      if (filterId === 'category') return { ...prev, category: 'all' };
      if (filterId === 'minPrice') return { ...prev, minPrice: undefined };
      if (filterId === 'maxPrice') return { ...prev, maxPrice: undefined };
      if (filterId === 'rating') return { ...prev, rating: 'any' };
      if (filterId === 'dealsOnly') return { ...prev, dealsOnly: false };
      if (filterId === 'inStockOnly') return { ...prev, inStockOnly: false };
      if (filterId === 'homeDelivery') return { ...prev, fulfilment: { ...prev.fulfilment, homeDelivery: false } };
      if (filterId === 'storePickup') return { ...prev, fulfilment: { ...prev.fulfilment, storePickup: false } };
      if (filterId === 'cashOnDelivery') return { ...prev, fulfilment: { ...prev.fulfilment, cashOnDelivery: false } };
      if (filterId === 'openNow') return { ...prev, fulfilment: { ...prev.fulfilment, openNow: false } };
      if (filterId === 'verifiedOnly') return { ...prev, fulfilment: { ...prev.fulfilment, verifiedOnly: false } };
      return prev;
    });
    setCurrentPage(1);
  };

  const handleClearAllFilters = () => {
    setFilters({ ...EMPTY_SEARCH_FILTERS });
    setCurrentPage(1);
  };

  const firstPart = products.slice(0, 12);
  const secondPart = products.slice(12);
  const topShop = shops[0];
  const totalProducts = searchData?.meta?.total ?? products.length;
  const totalShops = shopsData?.meta?.total ?? shops.length;
  const totalPages = Math.max(1, searchData?.meta?.totalPages ?? 1);

  return (
    <div className={`max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 2xl:px-12 py-4 sm:py-6 pb-24 md:pb-8 space-y-4 sm:space-y-5 ${className}`}>
      <SearchBreadcrumb
        category={filters.category !== 'all' ? filters.category : 'Marketplace'}
        subCategory={searchQuery || 'All Products'}
      />

      <SearchResultsHeader
        query={searchQuery || (filters.category !== 'all' ? filters.category : 'all products')}
        totalProducts={totalProducts}
        totalShops={totalShops}
        radiusKm={5}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        sortOption={sortOption}
        onSortChange={setSortOption}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 lg:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="flex shrink-0 items-center gap-2 px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-800 bg-white hover:bg-gray-50 transition shadow-xs"
          >
            <SlidersHorizontal className="w-4 h-4 text-emerald-600" />
            Filters {activeFilters.length > 0 && `(${activeFilters.length})`}
          </button>
          <MobileGridSwitcher cols={mobileCols} onChange={setMobileCols} />
        </div>
        <ActiveFiltersBar
          filters={activeFilters}
          onRemoveFilter={handleRemoveFilter}
          onClearAll={handleClearAllFilters}
        />
      </div>

      <div className="hidden lg:block">
        <ActiveFiltersBar
          filters={activeFilters}
          onRemoveFilter={handleRemoveFilter}
          onClearAll={handleClearAllFilters}
        />
      </div>

      <div className="flex flex-col lg:flex-row items-start gap-6 lg:gap-8 pt-1">
        <div className="hidden lg:block w-[270px] shrink-0">
          <SearchFilterSidebar
            initialFilters={filters}
            onFilterChange={(next) => {
              setFilters(next);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="flex-1 w-full space-y-6">
          {activeTab === 'products' ? (
            productsLoading ? (
              <div className={getMobileGridClass(mobileCols, 'search')}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <div
                    key={n}
                    className={`${mobileCols === 4 ? 'h-28 sm:h-80 rounded-xl sm:rounded-2xl' : mobileCols === 3 ? 'h-40 sm:h-80 rounded-2xl' : 'h-60 sm:h-80 rounded-2xl'} bg-white border border-gray-100 animate-pulse`}
                  />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-gray-200 bg-white p-10 text-center space-y-2">
                <h3 className="text-base font-bold text-gray-900">No matching products found</h3>
                <p className="text-xs text-gray-500">
                  Try clearing some filters or searching a broader keyword.
                </p>
                <button
                  type="button"
                  onClick={handleClearAllFilters}
                  className="mt-2 px-4 py-2 rounded-xl bg-[#059669] text-white text-xs font-bold hover:bg-[#047857]"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <>
                <div className={getMobileGridClass(mobileCols, 'search')}>
                  {firstPart.map((prod) => (
                    <SearchProductCard
                      key={prod.id}
                      product={prod}
                      mobileCols={mobileCols}
                      onAddToCart={onAddToCart}
                    />
                  ))}
                </div>

                {topShop && (
                  <TopShopBanner
                    categoryKeyword={(searchQuery || 'LOCAL').toUpperCase()}
                    shopName={topShop.name}
                    stockCountText={`${topShop.productsCount} products in stock`}
                    rating={topShop.rating}
                    distance={topShop.distance ? `${topShop.distance} away` : undefined}
                    deliveryTime={topShop.deliveryTime}
                    onVisitShop={() => onVisitShop?.(topShop.id)}
                  />
                )}

                {secondPart.length > 0 && (
                  <div className={getMobileGridClass(mobileCols, 'search')}>
                    {secondPart.map((prod) => (
                      <SearchProductCard
                        key={prod.id}
                        product={prod}
                        mobileCols={mobileCols}
                        onAddToCart={onAddToCart}
                      />
                    ))}
                  </div>
                )}

                <SearchPagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </>
            )
          ) : shopsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-64 rounded-3xl bg-white border border-gray-100 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {shops.map((shop) => (
                <ShopCard key={shop.id} shop={shop} onClick={(s) => onVisitShop?.(s.id)} />
              ))}
            </div>
          )}
        </div>
      </div>

      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="absolute right-0 top-0 bottom-0 w-80 max-w-[90vw] bg-white flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 shrink-0">
              <span className="text-sm font-extrabold text-gray-900">Filters</span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close filters"
                className="p-1.5 rounded-xl hover:bg-gray-100 transition"
              >
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <SearchFilterSidebar
                initialFilters={filters}
                onFilterChange={(next) => {
                  setFilters(next);
                  setCurrentPage(1);
                }}
              />
            </div>
            <div className="px-4 py-3 border-t border-gray-100 shrink-0">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-extrabold py-3 rounded-2xl transition"
              >
                Show {totalProducts} Result{totalProducts === 1 ? '' : 's'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
