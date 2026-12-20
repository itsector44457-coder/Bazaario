'use client';

import React from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Store, Star, ShoppingCart, Package } from 'lucide-react';

export interface SearchProductItem {
  id: string;
  name: string;
  storeName: string;
  storeDistance?: string;
  price: number;
  originalPrice?: number;
  discountPercentage?: string;
  badge?: {
    text: string;
    variant: 'discount' | 'bestseller' | 'stock';
  };
  rating?: number;
  reviewsCount: number;
  image?: string;
  bgColor?: string;
}

import type { MobileGridCols } from '../products/MobileGridSwitcher';

interface SearchProductCardProps {
  product: SearchProductItem;
  mobileCols?: MobileGridCols;
  onAddToCart?: (product: SearchProductItem) => void;
  onClick?: (product: SearchProductItem) => void;
  className?: string;
}

export default function SearchProductCard({
  product,
  mobileCols = 2,
  onAddToCart,
  onClick,
  className = '',
}: SearchProductCardProps) {
  const isCompact3 = mobileCols === 3;
  const isCompact4 = mobileCols === 4;
  const router = useRouter();

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart?.(product);
  };

  const handleCardClick = () => {
    if (onClick) {
      onClick(product);
    } else {
      router.push(`/product?id=${encodeURIComponent(product.id)}`);
    }
  };

  return (
    <div
      onClick={handleCardClick}
      className={`group bg-white ${isCompact4 ? 'rounded-xl sm:rounded-2xl' : 'rounded-2xl'} border border-gray-100 hover:border-emerald-500/30 hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col justify-between cursor-pointer select-none ${className}`}
    >
      {/* Product Image Container */}
      <div
        className={`relative w-full overflow-hidden flex items-center justify-center transition-colors ${
          isCompact3 || isCompact4
            ? 'aspect-square sm:aspect-auto sm:h-52 p-1.5 sm:p-4'
            : 'h-40 sm:h-52 p-3 sm:p-4'
        }`}
        style={{ backgroundColor: product.bgColor || '#f3f7f5' }}
      >
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            className={`object-contain ${isCompact4 ? 'p-1.5 sm:p-4' : isCompact3 ? 'p-2 sm:p-4' : 'p-3 sm:p-4'} group-hover:scale-105 transition-transform duration-500`}
          />
        ) : (
          <Package className={`${isCompact4 ? 'w-6 h-6 sm:w-12 sm:h-12' : 'w-10 h-10 sm:w-12 sm:h-12'} text-emerald-700/25`} aria-hidden="true" />
        )}

        {/* Top-Left Badge */}
        {product.badge && (
          <span
            className={`absolute ${
              isCompact4
                ? 'top-1 left-1 px-1 py-0.5 text-[8px] sm:top-3 sm:left-3 sm:px-2 sm:py-0.5 sm:text-[11px]'
                : isCompact3
                  ? 'top-1.5 left-1.5 px-1.5 py-0.5 text-[8px] sm:top-3 sm:left-3 sm:px-2 sm:py-0.5 sm:text-[11px]'
                  : 'top-2.5 left-2.5 px-2 py-0.5 text-[10px] sm:top-3 sm:left-3 sm:text-[11px]'
            } font-bold rounded-md shadow-2xs z-10 ${
              product.badge.variant === 'discount'
                ? 'bg-[#fbbf24] text-gray-950 font-black'
                : product.badge.variant === 'bestseller'
                ? 'bg-[#059669] text-white'
                : 'bg-gray-900 text-white font-semibold'
            }`}
          >
            {product.badge.text}
          </span>
        )}
      </div>

      {/* Product Details */}
      <div className={`flex-1 flex flex-col justify-between ${isCompact4 ? 'p-1.5 space-y-1 sm:p-4 sm:space-y-2.5' : isCompact3 ? 'p-2 space-y-1.5 sm:p-4 sm:space-y-2.5' : 'p-3 space-y-2 sm:p-4 sm:space-y-2.5'}`}>
        <div>
          {/* Store Name & Distance */}
          <div className={`${isCompact3 || isCompact4 ? 'hidden sm:flex' : 'flex'} items-center gap-1.5 text-xs text-gray-500 mb-1`}>
            <Store className="w-3.5 h-3.5 text-[#059669] shrink-0" />
            <span className="truncate font-medium text-gray-700">
              {product.storeName}{product.storeDistance ? ` · ${product.storeDistance}` : ''}
            </span>
          </div>

          {/* Title */}
          <h3 className={`font-bold text-gray-900 leading-snug group-hover:text-[#084c37] transition ${
            isCompact4
              ? 'text-[10px] line-clamp-1 sm:text-base sm:line-clamp-1'
              : isCompact3
                ? 'text-[11px] line-clamp-2 sm:text-base sm:line-clamp-1'
                : 'text-xs sm:text-base line-clamp-1'
          }`}>
            {product.name}
          </h3>

          {/* Rating */}
          {product.rating !== undefined && product.rating > 0 && (
            <div className={`${isCompact3 || isCompact4 ? 'hidden sm:flex' : 'flex'} items-center gap-1 text-xs text-gray-500 mt-1`}>
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span className="font-bold text-gray-900">{product.rating}</span>
              <span className="text-gray-400">({product.reviewsCount})</span>
            </div>
          )}
        </div>

        {/* Price & Add to Cart Button */}
        <div className={`${isCompact4 ? 'pt-0.5 sm:pt-2' : 'pt-1 sm:pt-2'} flex items-center justify-between gap-1`}>
          <div className="flex items-baseline gap-1 sm:gap-1.5 min-w-0">
            <span className={`${isCompact4 ? 'text-[11px] sm:text-lg' : isCompact3 ? 'text-xs sm:text-lg' : 'text-sm sm:text-lg'} font-bold text-gray-900 truncate`}>
              ₹{product.price.toLocaleString()}
            </span>
            {product.originalPrice && (
              <span className={`${isCompact3 || isCompact4 ? 'hidden sm:inline' : 'inline'} text-[10px] sm:text-xs text-gray-400 line-through`}>
                ₹{product.originalPrice.toLocaleString()}
              </span>
            )}
          </div>

          {/* Green Cart Button */}
          <button
            type="button"
            onClick={handleAdd}
            aria-label="Add to cart"
            className={`${isCompact4 ? 'hidden sm:flex sm:w-9 sm:h-9' : isCompact3 ? 'flex w-7 h-7 sm:w-9 sm:h-9' : 'flex w-8 h-8 sm:w-9 sm:h-9'} rounded-lg sm:rounded-xl bg-[#059669] hover:bg-[#047857] active:scale-95 text-white items-center justify-center shadow-2xs transition cursor-pointer shrink-0`}
          >
            <ShoppingCart className={`${isCompact3 ? 'w-3.5 h-3.5 sm:w-4 sm:h-4' : 'w-4 h-4'} stroke-[2.2]`} />
          </button>
        </div>
      </div>
    </div>
  );
}

