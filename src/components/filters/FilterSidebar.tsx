'use client';

import React, { useEffect, useState } from 'react';
import { Check, RotateCcw, Star } from 'lucide-react';
import { useProductFacets } from '@/lib/hooks/useProducts';

export interface FilterState {
  category: string;
  brands: string[];
  minPrice?: number;
  maxPrice?: number;
  minRating: number;
  dealsOnly: boolean;
  inStockOnly: boolean;
  openNow: boolean;
  homeDelivery: boolean;
  storePickup: boolean;
  cod: boolean;
  verifiedOnly: boolean;
}

export const EMPTY_FILTERS: FilterState = {
  category: 'all',
  brands: [],
  minPrice: undefined,
  maxPrice: undefined,
  minRating: 0,
  dealsOnly: false,
  inStockOnly: false,
  openNow: false,
  homeDelivery: false,
  storePickup: false,
  cod: false,
  verifiedOnly: false,
};

interface FilterSidebarProps {
  initialFilters?: Partial<FilterState>;
  onApplyFilters?: (filters: FilterState) => void;
  className?: string;
}

export default function FilterSidebar({
  initialFilters,
  onApplyFilters,
  className = '',
}: FilterSidebarProps) {
  const { data: facets, isLoading } = useProductFacets();

  const [selectedCategory, setSelectedCategory] = useState(
    initialFilters?.category || 'all'
  );
  const [selectedBrands, setSelectedBrands] = useState<string[]>(
    initialFilters?.brands ?? []
  );
  const [minPriceInput, setMinPriceInput] = useState<string>(
    initialFilters?.minPrice !== undefined ? String(initialFilters.minPrice) : ''
  );
  const [maxPriceInput, setMaxPriceInput] = useState<string>(
    initialFilters?.maxPrice !== undefined ? String(initialFilters.maxPrice) : ''
  );
  const [minRating, setMinRating] = useState<number>(initialFilters?.minRating ?? 0);
  const [dealsOnly, setDealsOnly] = useState<boolean>(initialFilters?.dealsOnly ?? false);
  const [inStockOnly, setInStockOnly] = useState<boolean>(initialFilters?.inStockOnly ?? false);
  const [openNow, setOpenNow] = useState<boolean>(initialFilters?.openNow ?? false);
  const [homeDelivery, setHomeDelivery] = useState<boolean>(initialFilters?.homeDelivery ?? false);
  const [storePickup, setStorePickup] = useState<boolean>(initialFilters?.storePickup ?? false);
  const [cod, setCod] = useState<boolean>(initialFilters?.cod ?? false);
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(initialFilters?.verifiedOnly ?? false);

  // Sync draft state when parent updates filters externally (e.g. navbar category or chip removal)
  useEffect(() => {
    setSelectedCategory(initialFilters?.category || 'all');
    setSelectedBrands(initialFilters?.brands ?? []);
    setMinPriceInput(initialFilters?.minPrice !== undefined ? String(initialFilters.minPrice) : '');
    setMaxPriceInput(initialFilters?.maxPrice !== undefined ? String(initialFilters.maxPrice) : '');
    setMinRating(initialFilters?.minRating ?? 0);
    setDealsOnly(initialFilters?.dealsOnly ?? false);
    setInStockOnly(initialFilters?.inStockOnly ?? false);
    setOpenNow(initialFilters?.openNow ?? false);
    setHomeDelivery(initialFilters?.homeDelivery ?? false);
    setStorePickup(initialFilters?.storePickup ?? false);
    setCod(initialFilters?.cod ?? false);
    setVerifiedOnly(initialFilters?.verifiedOnly ?? false);
  }, [
    initialFilters?.category,
    initialFilters?.brands,
    initialFilters?.minPrice,
    initialFilters?.maxPrice,
    initialFilters?.minRating,
    initialFilters?.dealsOnly,
    initialFilters?.inStockOnly,
    initialFilters?.openNow,
    initialFilters?.homeDelivery,
    initialFilters?.storePickup,
    initialFilters?.cod,
    initialFilters?.verifiedOnly,
  ]);

  const maxCatalogPrice = Math.max(
    1000,
    Math.ceil((facets?.price_range?.max ?? 0) / 500) * 500
  );

  const sliderValue =
    maxPriceInput !== '' && Number.isFinite(Number(maxPriceInput))
      ? Math.min(maxCatalogPrice, Math.max(0, Number(maxPriceInput)))
      : maxCatalogPrice;

  const parsePrice = (raw: string): number | undefined => {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    const num = Number(trimmed);
    return Number.isFinite(num) && num >= 0 ? num : undefined;
  };

  const toggleBrand = (brandName: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brandName)
        ? prev.filter((b) => b !== brandName)
        : [...prev, brandName]
    );
  };

  const handleApply = () => {
    onApplyFilters?.({
      category: selectedCategory,
      brands: selectedBrands,
      minPrice: parsePrice(minPriceInput),
      maxPrice: parsePrice(maxPriceInput),
      minRating,
      dealsOnly,
      inStockOnly,
      openNow,
      homeDelivery,
      storePickup,
      cod,
      verifiedOnly,
    });
  };

  const handleReset = () => {
    setSelectedCategory('all');
    setSelectedBrands([]);
    setMinPriceInput('');
    setMaxPriceInput('');
    setMinRating(0);
    setDealsOnly(false);
    setInStockOnly(false);
    setOpenNow(false);
    setHomeDelivery(false);
    setStorePickup(false);
    setCod(false);
    setVerifiedOnly(false);
    onApplyFilters?.({ ...EMPTY_FILTERS });
  };

  const categories = facets?.categories ?? [];
  const brands = facets?.brands ?? [];

  return (
    <aside className={`w-full space-y-5 select-none ${className}`}>
      {/* 1. Categories Card (Live from DB) */}
      <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-gray-900 text-base">Categories</h3>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-500 hover:text-emerald-700 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-[13px] transition cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#dcfce7] text-[#065f46] font-bold'
                : 'text-gray-700 hover:bg-gray-50'
            }`}
          >
            <span>All Products</span>
            <span
              className={`text-[11px] ${
                selectedCategory === 'all' ? 'text-[#065f46] font-bold' : 'text-gray-400'
              }`}
            >
              {facets ? facets.total_products : '—'}
            </span>
          </button>

          {isLoading ? (
            <div className="space-y-1.5 pt-1">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-8 rounded-xl bg-gray-100 animate-pulse" />
              ))}
            </div>
          ) : (
            categories.map((cat) => {
              const catKey = cat.slug || cat.id;
              const isSelected = selectedCategory === catKey || selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(catKey)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-[13px] transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#dcfce7] text-[#065f46] font-bold'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                  <span
                    className={`text-[11px] ${
                      isSelected ? 'text-[#065f46] font-bold' : 'text-gray-400'
                    }`}
                  >
                    {cat.product_count}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* 2. Real Filters Card */}
      <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs space-y-5">
        {/* Price Range */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-sm font-bold text-gray-900">
            <span>Price range</span>
            <span className="text-xs text-emerald-800 font-bold">
              {maxPriceInput ? `Up to ₹${Number(maxPriceInput).toLocaleString('en-IN')}` : 'Any price'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              value={minPriceInput}
              onChange={(e) => setMinPriceInput(e.target.value)}
              placeholder="Min ₹"
              aria-label="Minimum price"
              className="w-full rounded-xl border border-gray-200 px-2.5 py-1.5 text-xs text-gray-900 outline-none focus:border-emerald-600"
            />
            <span className="text-gray-400 text-xs">–</span>
            <input
              type="number"
              min={0}
              value={maxPriceInput}
              onChange={(e) => setMaxPriceInput(e.target.value)}
              placeholder="Max ₹"
              aria-label="Maximum price"
              className="w-full rounded-xl border border-gray-200 px-2.5 py-1.5 text-xs text-gray-900 outline-none focus:border-emerald-600"
            />
          </div>
          <input
            type="range"
            min={0}
            max={maxCatalogPrice}
            step={50}
            value={sliderValue}
            onChange={(e) => {
              const val = Number(e.target.value);
              setMaxPriceInput(val >= maxCatalogPrice ? '' : String(val));
            }}
            aria-label="Maximum price slider"
            className="w-full accent-[#059669] cursor-pointer"
          />
          <div className="flex items-center justify-between text-[11px] text-gray-400 font-medium">
            <span>₹0</span>
            <span>₹{maxCatalogPrice.toLocaleString('en-IN')}+</span>
          </div>
        </div>

        {/* Brands (Live from DB) */}
        {brands.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-gray-100">
            <label className="block text-sm font-bold text-gray-900">Brand</label>
            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {brands.map((brand) => {
                const isChecked = selectedBrands.includes(brand.name);
                return (
                  <button
                    key={brand.name}
                    type="button"
                    onClick={() => toggleBrand(brand.name)}
                    className="w-full flex items-center justify-between text-xs text-gray-700 cursor-pointer py-0.5 hover:text-gray-950"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-4 h-4 shrink-0 rounded border flex items-center justify-center transition ${
                          isChecked
                            ? 'bg-[#059669] border-[#059669] text-white'
                            : 'border-gray-300 bg-white'
                        }`}
                      >
                        {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <span className={`truncate ${isChecked ? 'font-bold text-gray-900' : ''}`}>
                        {brand.name}
                      </span>
                    </span>
                    <span className="text-[11px] text-gray-400 shrink-0">{brand.count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Rating */}
        <div className="space-y-2 pt-2 border-t border-gray-100">
          <label className="block text-sm font-bold text-gray-900">Rating</label>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { value: 0, label: 'Any' },
              { value: 3, label: '3★+' },
              { value: 4, label: '4★+' },
            ].map((item) => {
              const isSelected = minRating === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setMinRating(item.value)}
                  className={`py-1.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#059669] border-[#059669] text-white'
                      : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {item.value > 0 && (
                    <Star className={`w-3 h-3 ${isSelected ? 'fill-white text-white' : 'fill-amber-400 text-amber-400'}`} />
                  )}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Deals & Shop Options */}
        <div className="space-y-2 pt-2 border-t border-gray-100">
          <label className="block text-sm font-bold text-gray-900">Availability &amp; shop</label>
          <div className="space-y-2 text-xs text-gray-700">
            {[
              { label: 'Deals / Discounts only', checked: dealsOnly, set: setDealsOnly },
              { label: 'In stock only', checked: inStockOnly, set: setInStockOnly },
              { label: 'Home delivery', checked: homeDelivery, set: setHomeDelivery },
              { label: 'Store pickup', checked: storePickup, set: setStorePickup },
              { label: 'Cash on delivery (COD)', checked: cod, set: setCod },
              { label: 'Open now', checked: openNow, set: setOpenNow },
              { label: 'Verified shops only', checked: verifiedOnly, set: setVerifiedOnly },
            ].map((opt) => (
              <label key={opt.label} className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={opt.checked}
                  onChange={(e) => opt.set(e.target.checked)}
                  className="w-4 h-4 rounded text-[#059669] focus:ring-emerald-500 accent-[#059669]"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Apply Filters Button */}
        <button
          type="button"
          onClick={handleApply}
          className="w-full bg-[#084c37] hover:bg-[#063d2c] active:scale-[0.98] text-white py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-xs transition cursor-pointer"
        >
          Apply filters
        </button>
      </div>
    </aside>
  );
}
