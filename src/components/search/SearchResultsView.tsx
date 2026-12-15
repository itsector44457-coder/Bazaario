'use client';

import React, { useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import SearchBreadcrumb from './SearchBreadcrumb';
import SearchResultsHeader, { SearchTabType, SortOptionType } from './SearchResultsHeader';
import ActiveFiltersBar, { ActiveFilterItem } from './ActiveFiltersBar';
import SearchFilterSidebar, { SearchFilterState } from './SearchFilterSidebar';
import SearchProductCard, { SearchProductItem } from './SearchProductCard';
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

  const [filters, setFilters] = useState<Partial<SearchFilterState>>({
    category: initialCategory || '',
  });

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
    category: (filters.category && filters.category !== 'all' ? filters.category : initialCategory) || undefined,
    min_price: filters.minPrice,
    max_price: filters.maxPrice,
    min_rating: minRating,
    has_delivery: filters.fulfilment?.homeDelivery || undefined,
    has_pickup: filters.fulfilment?.storePickup || undefined,
    sort: sortMap[sortOption] ?? 'relevance',
    page: currentPage,
    limit: 12,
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
        storeName: p.shop_name || 'Local Bazaario Store',
        storeDistance: p.store_distance || '1.2 km',
        price: Number(p.price),
        originalPrice: orig,
        discountPercentage: pct > 0 ? `-${pct}%` : undefined,
        badge,
        rating: Number(p.rating) || 4.5,
        reviewsCount: Number(p.reviews_count) || 0,
        image:
          p.images?.[0] ||
          'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
        bgColor: '#edf5f0',
      };
    });
  }, [searchData]);

  const shops: ShopItem[] = useMemo(() => {
    return (shopsData?.shops ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category_name || 'Local Store',
      distance: s.distance_label || '1.2 km',
      deliveryTime: s.has_delivery ? '35 min' : 'Pickup only',
      rating: Number(s.rating) || 4.6,
      productsCount: Number(s.products_count) || 12,
      isOpen: true,
      verified: s.status === 'approved',
      image:
        s.photo_url ||
        'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=600&q=80',
    }));
  }, [shopsData]);

  const activeFilters: ActiveFilterItem[] = useMemo(() => {
    const list: ActiveFilterItem[] = [];
    if (filters.category) {
      list.push({ id: 'category', label: `Category: ${filters.category}`, type: 'category' });
    }
    if (filters.maxPrice) {
      list.push({ id: 'price', label: `Under ₹${filters.maxPrice}`, type: 'price' });
    }
    if (filters.rating && filters.rating !== 'any') {
      list.push({
        id: 'rating',
        label: filters.rating === '4plus' ? '4★ & above' : '3★ & above',
        type: 'rating',
      });
    }
    return list;
  }, [filters]);

  const handleRemoveFilter = (filterId: string) => {
    setFilters((prev) => {
      const next = { ...prev };
      if (filterId === 'category') next.category = '';
      if (filterId === 'price') next.maxPrice = undefined;
      if (filterId === 'rating') next.rating = 'any';
      return next;
    });
  };

  const handleClearAllFilters = () => {
    setFilters({});
    setCurrentPage(1);
  };

  const firstPart = products.slice(0, 6);
  const secondPart = products.slice(6);
  const topShop = shops[0];
  const totalProducts = searchData?.meta?.total ?? products.length;
  const totalShops = shopsData?.meta?.total ?? shops.length;
  const totalPages = Math.max(1, searchData?.meta?.totalPages ?? 1);

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 space-y-5 ${className}`}>
      <SearchBreadcrumb
        category={filters.category || initialCategory || 'Marketplace'}
        subCategory={searchQuery || 'All Products'}
      />

      <SearchResultsHeader
        query={searchQuery || initialCategory || 'all products'}
        totalProducts={totalProducts}
        totalShops={totalShops}
        radiusKm={5}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        sortOption={sortOption}
        onSortChange={setSortOption}
      />

      <div className="flex items-center gap-3 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileFilterOpen(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 bg-white hover:bg-gray-50 transition shadow-xs"
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters {activeFilters.length > 0 && `(${activeFilters.length})`}
        </button>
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
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="h-80 rounded-2xl bg-white border border-gray-100 animate-pulse" />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-gray-200 bg-white p-12 text-center space-y-2">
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
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 lg:gap-5">
                  {firstPart.map((prod) => (
                    <SearchProductCard key={prod.id} product={prod} onAddToCart={onAddToCart} />
                  ))}
                </div>

                {topShop && (
                  <TopShopBanner
                    categoryKeyword={(searchQuery || 'LOCAL').toUpperCase()}
                    shopName={topShop.name}
                    stockCountText={`${topShop.productsCount} products in stock`}
                    rating={topShop.rating}
                    distance={`${topShop.distance} away`}
                    deliveryTime={`Delivers in ${topShop.deliveryTime}`}
                    onVisitShop={() => onVisitShop?.(topShop.id)}
                  />
                )}

                {secondPart.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 lg:gap-5">
                    {secondPart.map((prod) => (
                      <SearchProductCard key={prod.id} product={prod} onAddToCart={onAddToCart} />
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
              <button onClick={() => setMobileFilterOpen(false)} className="p-1.5 rounded-xl hover:bg-gray-100 transition">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <SearchFilterSidebar
                initialFilters={filters}
                onFilterChange={(next) => setFilters(next)}
              />
            </div>
            <div className="px-4 py-3 border-t border-gray-100 shrink-0">
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="w-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-extrabold py-3 rounded-2xl transition"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
