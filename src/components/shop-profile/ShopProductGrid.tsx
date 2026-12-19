'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import ShopProductCard, { ShopCatalogProduct } from './ShopProductCard';

interface ShopProductGridProps {
  products?: ShopCatalogProduct[];
  selectedCategory?: string;
  onAddToCart?: (product: ShopCatalogProduct) => void;
  className?: string;
}

export default function ShopProductGrid({
  products = [],
  selectedCategory = 'all',
  onAddToCart,
  className = '',
}: ShopProductGridProps) {
  const [sortOption, setSortOption] = useState<'popular' | 'price-low' | 'price-high' | 'rating'>('popular');
  const [visibleCount, setVisibleCount] = useState(6);

  // Filter by category
  const filtered = products.filter((p) => {
    if (selectedCategory === 'all') return true;
    return p.category === selectedCategory;
  });

  // Sort
  const sorted = [...filtered].sort((a, b) => {
    if (sortOption === 'price-low') return a.price - b.price;
    if (sortOption === 'price-high') return b.price - a.price;
    if (sortOption === 'rating') return b.rating - a.rating;
    return b.reviewsCount - a.reviewsCount; // popular
  });

  const displayedProducts = sorted.slice(0, visibleCount);

  return (
    <div className={`w-full space-y-5 select-none ${className}`}>
      {/* 1. Header Bar: Showing Count & Sort Dropdown */}
      <div className="flex items-center justify-between">
        <p className="text-xs sm:text-sm font-semibold text-gray-700">
          Showing <span className="text-gray-900 font-bold">{sorted.length}</span> products
        </p>

        <div className="relative">
          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value as any)}
            className="appearance-none bg-white border border-gray-200 text-gray-800 text-xs sm:text-sm font-semibold rounded-xl pl-3.5 pr-8 py-1.5 focus:outline-none focus:border-emerald-600 cursor-pointer shadow-2xs hover:border-gray-300"
          >
            <option value="popular">Popular</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
          <ChevronDown className="w-4 h-4 text-gray-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* 2. Products 3-Column Grid */}
      {displayedProducts.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center text-gray-500 border border-gray-100">
          <p className="font-semibold text-sm">No products in this category yet.</p>
          <p className="text-xs text-gray-400 mt-1">Check back later or browse other categories.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
          {displayedProducts.map((prod) => (
            <ShopProductCard
              key={prod.id}
              product={prod}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}

      {/* 3. Load More Products Button (Image 2) */}
      {visibleCount < sorted.length && (
        <div className="pt-3 pb-4 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + 3)}
            className="w-full sm:w-auto px-12 py-3 rounded-2xl border border-gray-200 bg-white hover:bg-gray-50 active:scale-98 text-gray-800 font-bold text-xs sm:text-sm shadow-2xs transition cursor-pointer text-center"
          >
            Load more products
          </button>
        </div>
      )}
    </div>
  );
}

