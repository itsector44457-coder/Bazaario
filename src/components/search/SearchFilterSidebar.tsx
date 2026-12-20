'use client';

import React, { useEffect, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { useProductFacets } from '@/lib/hooks/useProducts';

export interface SearchFilterState {
  category: string;
  minPrice?: number;
  maxPrice?: number;
  brands: string[];
  rating: string; // 'any' | '3plus' | '4plus'
  dealsOnly: boolean;
  inStockOnly: boolean;
  fulfilment: {
    homeDelivery: boolean;
    storePickup: boolean;
    cashOnDelivery: boolean;
    openNow: boolean;
    verifiedOnly: boolean;
  };
}

export const EMPTY_SEARCH_FILTERS: SearchFilterState = {
  category: 'all',
  minPrice: undefined,
  maxPrice: undefined,
  brands: [],
  rating: 'any',
  dealsOnly: false,
  inStockOnly: false,
  fulfilment: {
    homeDelivery: false,
    storePickup: false,
    cashOnDelivery: false,
    openNow: false,
    verifiedOnly: false,
  },
};

interface SearchFilterSidebarProps {
  initialFilters?: Partial<SearchFilterState>;
  onFilterChange?: (filters: SearchFilterState) => void;
  className?: string;
}

const RATING_OPTIONS = [
  { id: 'any', label: 'Any' },
  { id: '3plus', label: '3★+' },
  { id: '4plus', label: '4★+' },
];

export default function SearchFilterSidebar({
  initialFilters,
  onFilterChange,
  className = '',
}: SearchFilterSidebarProps) {
  const { data: facets, isLoading } = useProductFacets();

  const [category, setCategory] = useState<string>(initialFilters?.category || 'all');
  const [minPrice, setMinPrice] = useState<number | undefined>(initialFilters?.minPrice);
  const [maxPrice, setMaxPrice] = useState<number | undefined>(initialFilters?.maxPrice);
  const [selectedBrands, setSelectedBrands] = useState<string[]>(initialFilters?.brands ?? []);
  const [rating, setRating] = useState<string>(initialFilters?.rating || 'any');
  const [dealsOnly, setDealsOnly] = useState<boolean>(initialFilters?.dealsOnly ?? false);
  const [inStockOnly, setInStockOnly] = useState<boolean>(initialFilters?.inStockOnly ?? false);
  const [fulfilment, setFulfilment] = useState({
    homeDelivery: initialFilters?.fulfilment?.homeDelivery ?? false,
    storePickup: initialFilters?.fulfilment?.storePickup ?? false,
    cashOnDelivery: initialFilters?.fulfilment?.cashOnDelivery ?? false,
    openNow: initialFilters?.fulfilment?.openNow ?? false,
    verifiedOnly: initialFilters?.fulfilment?.verifiedOnly ?? false,
  });

  useEffect(() => {
    setCategory(initialFilters?.category || 'all');
    setMinPrice(initialFilters?.minPrice);
    setMaxPrice(initialFilters?.maxPrice);
    setSelectedBrands(initialFilters?.brands ?? []);
    setRating(initialFilters?.rating || 'any');
    setDealsOnly(initialFilters?.dealsOnly ?? false);
    setInStockOnly(initialFilters?.inStockOnly ?? false);
    setFulfilment({
      homeDelivery: initialFilters?.fulfilment?.homeDelivery ?? false,
      storePickup: initialFilters?.fulfilment?.storePickup ?? false,
      cashOnDelivery: initialFilters?.fulfilment?.cashOnDelivery ?? false,
      openNow: initialFilters?.fulfilment?.openNow ?? false,
      verifiedOnly: initialFilters?.fulfilment?.verifiedOnly ?? false,
    });
  }, [initialFilters]);

  const maxCatalogPrice = Math.max(
    1000,
    Math.ceil((facets?.price_range?.max ?? 0) / 500) * 500
  );

  const notifyChange = (updates: Partial<SearchFilterState> = {}) => {
    onFilterChange?.({
      category,
      minPrice,
      maxPrice,
      brands: selectedBrands,
      rating,
      dealsOnly,
      inStockOnly,
      fulfilment,
      ...updates,
    });
  };

  const toggleBrand = (brandName: string) => {
    const updated = selectedBrands.includes(brandName)
      ? selectedBrands.filter((b) => b !== brandName)
      : [...selectedBrands, brandName];
    setSelectedBrands(updated);
    notifyChange({ brands: updated });
  };

  const toggleFulfilment = (key: keyof typeof fulfilment) => {
    const updated = { ...fulfilment, [key]: !fulfilment[key] };
    setFulfilment(updated);
    notifyChange({ fulfilment: updated });
  };

  const handleReset = () => {
    setCategory('all');
    setMinPrice(undefined);
    setMaxPrice(undefined);
    setSelectedBrands([]);
    setRating('any');
    setDealsOnly(false);
    setInStockOnly(false);
    setFulfilment({
      homeDelivery: false,
      storePickup: false,
      cashOnDelivery: false,
      openNow: false,
      verifiedOnly: false,
    });
    onFilterChange?.({ ...EMPTY_SEARCH_FILTERS });
  };

  const categories = facets?.categories ?? [];
  const brands = facets?.brands ?? [];

  return (
    <aside
      className={`w-full max-w-[270px] space-y-6 select-none text-gray-900 ${className}`}
      aria-label="Search Filters"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-extrabold text-sm text-gray-900">Filters</h2>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-emerald-700 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      {/* 1. Category (Live from DB) */}
      <div className="space-y-2.5">
        <h3 className="font-bold text-sm text-gray-900">Category</h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              notifyChange({ category: 'all' });
            }}
            className={`w-full text-left text-xs transition cursor-pointer flex items-center justify-between rounded-lg px-2.5 py-1.5 ${
              !category || category === 'all'
                ? 'bg-emerald-50 text-[#059669] font-bold'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium'
            }`}
          >
            <span>All Categories</span>
            <span>({facets ? facets.total_products : '—'})</span>
          </button>

          {isLoading ? (
            <div className="space-y-1.5">
              {[1, 2].map((n) => (
                <div key={n} className="h-7 rounded-lg bg-gray-100 animate-pulse" />
              ))}
            </div>
          ) : (
            categories.map((item) => {
              const catKey = item.slug || item.id;
              const isSelected = category === catKey || category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCategory(catKey);
                    notifyChange({ category: catKey });
                  }}
                  className={`w-full text-left text-xs transition cursor-pointer flex items-center justify-between rounded-lg px-2.5 py-1.5 ${
                    isSelected
                      ? 'bg-emerald-50 text-[#059669] font-bold'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium'
                  }`}
                >
                  <span className="truncate">{item.name}</span>
                  <span className={isSelected ? 'text-[#059669]' : 'text-gray-400'}>
                    ({item.product_count})
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* 2. Price (Working Min + Max inputs + slider) */}
      <div className="space-y-2.5 pt-2 border-t border-gray-100">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-gray-900">Price</h3>
          <span className="text-[11px] font-bold text-emerald-700">
            {maxPrice !== undefined ? `Up to ₹${maxPrice.toLocaleString('en-IN')}` : 'Any'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            value={minPrice ?? ''}
            onChange={(e) => {
              const raw = e.target.value.trim();
              const val = raw === '' ? undefined : Math.max(0, Number(raw));
              setMinPrice(val);
              notifyChange({ minPrice: val });
            }}
            placeholder="Min ₹"
            aria-label="Minimum price"
            className="flex-1 w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 font-medium focus:outline-none focus:border-emerald-600"
          />
          <span className="text-gray-400 text-xs font-medium">–</span>
          <input
            type="number"
            min={0}
            value={maxPrice ?? ''}
            onChange={(e) => {
              const raw = e.target.value.trim();
              const val = raw === '' ? undefined : Math.max(0, Number(raw));
              setMaxPrice(val);
              notifyChange({ maxPrice: val });
            }}
            placeholder="Max ₹"
            aria-label="Maximum price"
            className="flex-1 w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 font-medium focus:outline-none focus:border-emerald-600"
          />
        </div>
        <input
          type="range"
          min={0}
          max={maxCatalogPrice}
          step={50}
          value={maxPrice !== undefined ? Math.min(maxPrice, maxCatalogPrice) : maxCatalogPrice}
          onChange={(e) => {
            const val = Number(e.target.value);
            const nextMax = val >= maxCatalogPrice ? undefined : val;
            setMaxPrice(nextMax);
            notifyChange({ maxPrice: nextMax });
          }}
          className="w-full accent-[#059669] cursor-pointer"
          aria-label="Maximum Price Slider"
        />
        <div className="flex items-center justify-between text-[11px] text-gray-400">
          <span>₹0</span>
          <span>₹{maxCatalogPrice.toLocaleString('en-IN')}+</span>
        </div>
      </div>

      {/* 3. Brand (Live from DB) */}
      {brands.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-gray-100">
          <h3 className="font-bold text-sm text-gray-900">Brand</h3>
          <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
            {brands.map((brand) => {
              const isChecked = selectedBrands.includes(brand.name);
              return (
                <button
                  key={brand.name}
                  type="button"
                  onClick={() => toggleBrand(brand.name)}
                  className="w-full flex items-center justify-between text-xs text-gray-700 cursor-pointer select-none group"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-4 h-4 shrink-0 rounded border flex items-center justify-center transition ${
                        isChecked
                          ? 'bg-[#059669] border-[#059669] text-white'
                          : 'border-gray-300 bg-white group-hover:border-gray-400'
                      }`}
                    >
                      {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <span className={`truncate ${isChecked ? 'font-semibold text-gray-900' : ''}`}>
                      {brand.name}
                    </span>
                  </span>
                  <span className="text-gray-400 shrink-0">{brand.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Rating */}
      <div className="space-y-2.5 pt-2 border-t border-gray-100">
        <h3 className="font-bold text-sm text-gray-900">Rating</h3>
        <div className="grid grid-cols-3 gap-1.5">
          {RATING_OPTIONS.map((item) => {
            const isSelected = rating === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setRating(item.id);
                  notifyChange({ rating: item.id });
                }}
                className={`py-1.5 text-xs font-semibold rounded-lg text-center transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#059669] text-white shadow-xs'
                    : 'bg-white border border-gray-200 text-gray-700 hover:border-gray-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Deals & Availability */}
      <div className="space-y-2 pt-2 border-t border-gray-100">
        <h3 className="font-bold text-sm text-gray-900">Availability &amp; Offers</h3>
        {[
          {
            label: 'Deals / Discounts only',
            checked: dealsOnly,
            onToggle: () => {
              const next = !dealsOnly;
              setDealsOnly(next);
              notifyChange({ dealsOnly: next });
            },
          },
          {
            label: 'In stock only',
            checked: inStockOnly,
            onToggle: () => {
              const next = !inStockOnly;
              setInStockOnly(next);
              notifyChange({ inStockOnly: next });
            },
          },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.onToggle}
            className="w-full flex items-center gap-2 text-xs text-gray-700 cursor-pointer select-none group"
          >
            <span
              className={`w-4 h-4 shrink-0 rounded border flex items-center justify-center transition ${
                item.checked
                  ? 'bg-[#059669] border-[#059669] text-white'
                  : 'border-gray-300 bg-white group-hover:border-gray-400'
              }`}
            >
              {item.checked && <Check className="w-3 h-3 stroke-[3]" />}
            </span>
            <span className={item.checked ? 'font-semibold text-gray-900' : ''}>{item.label}</span>
          </button>
        ))}
      </div>

      {/* 6. Fulfilment & Shop */}
      <div className="space-y-2 pt-2 border-t border-gray-100">
        <h3 className="font-bold text-sm text-gray-900">Fulfilment &amp; Shop</h3>
        {(
          [
            { key: 'homeDelivery', label: 'Home delivery' },
            { key: 'storePickup', label: 'Store pickup' },
            { key: 'cashOnDelivery', label: 'Cash on delivery' },
            { key: 'openNow', label: 'Open now' },
            { key: 'verifiedOnly', label: 'Verified shops only' },
          ] as { key: keyof typeof fulfilment; label: string }[]
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => toggleFulfilment(item.key)}
            className="w-full flex items-center gap-2 text-xs text-gray-700 cursor-pointer select-none group"
          >
            <span
              className={`w-4 h-4 shrink-0 rounded border flex items-center justify-center transition ${
                fulfilment[item.key]
                  ? 'bg-[#059669] border-[#059669] text-white'
                  : 'border-gray-300 bg-white group-hover:border-gray-400'
              }`}
            >
              {fulfilment[item.key] && <Check className="w-3 h-3 stroke-[3]" />}
            </span>
            <span className={fulfilment[item.key] ? 'font-semibold text-gray-900' : ''}>
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </aside>
  );
}
