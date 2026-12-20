
'use client';

import React from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Store,
  Star,
  ShoppingCart,
  Heart,
  ArrowUpRight,
  MapPin,
  Tag,
  Package,
} from 'lucide-react';

export interface TrendingProductItem {
  id: string;
  name: string;
  category?: string;
  shopId?: string;
  storeName?: string;
  storeDistance?: string;
  price: number;
  originalPrice?: number;
  discountPercentage?: string;
  deliveryTag?: string;
  rating?: number;
  reviewsCount?: number;
  image?: string;
  isWishlisted?: boolean;
}

import type { MobileGridCols } from './MobileGridSwitcher';

interface TrendingProductCardProps {
  product: TrendingProductItem;
  mobileCols?: MobileGridCols;
  onAddToCart?: (product: TrendingProductItem) => void;
  onToggleWishlist?: (id: string) => void;
  onClick?: (product: TrendingProductItem) => void;
  className?: string;
}

export default function TrendingProductCard({
  product,
  mobileCols = 2,
  onAddToCart,
  onToggleWishlist,
  onClick,
  className = '',
}: TrendingProductCardProps) {
  const isCompact3 = mobileCols === 3;
  const isCompact4 = mobileCols === 4;
  const router = useRouter();

  const wishlisted = product.isWishlisted ?? false;

  const discount =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(
          ((product.originalPrice - product.price) /
            product.originalPrice) *
            100
        )
      : null;

  const handleWishlist = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();

    onToggleWishlist?.(product.id);
  };

  const handleAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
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
    <article
      onClick={handleCardClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCardClick();
        }
      }}
      role="link"
      tabIndex={0}
      aria-label={`View ${product.name}`}
      className={`
        group relative flex h-full flex-col overflow-hidden
        ${isCompact4 ? 'rounded-xl sm:rounded-[24px]' : isCompact3 ? 'rounded-2xl sm:rounded-[24px]' : 'rounded-[20px] sm:rounded-[24px]'}
        border border-slate-200/80 bg-white
        shadow-sm transition-all duration-300
        hover:-translate-y-1 hover:border-emerald-200
        hover:shadow-xl hover:shadow-emerald-900/10
        focus-visible:outline-none focus-visible:ring-2
        focus-visible:ring-emerald-500 focus-visible:ring-offset-2
        cursor-pointer
        ${className}
      `}
    >
      {/* IMAGE SECTION */}
      <div className={`relative ${isCompact3 || isCompact4 ? 'aspect-square sm:aspect-[4/3]' : 'aspect-[4/3]'} overflow-hidden bg-slate-50`}>

        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes={
              isCompact4
                ? '(max-width: 640px) 25vw, (max-width: 1024px) 33vw, 25vw'
                : isCompact3
                  ? '(max-width: 640px) 33vw, (max-width: 1024px) 33vw, 25vw'
                  : '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw'
            }
            className="
              object-cover transition-transform duration-700
              ease-out group-hover:scale-110
            "
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-slate-300">
            <Package size={isCompact4 ? 22 : isCompact3 ? 28 : 36} aria-hidden="true" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-white/10 pointer-events-none" />

        {/* DISCOUNT BADGE */}
        {(product.discountPercentage || discount !== null) && (
          <div className={`
            absolute z-10 flex items-center gap-0.5 sm:gap-1
            rounded-md sm:rounded-lg bg-amber-400 font-extrabold uppercase tracking-wide
            text-slate-950 shadow-md
            ${isCompact4 ? 'left-1 top-1 px-1 py-0.5 text-[8px] sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[10px]' : isCompact3 ? 'left-1.5 top-1.5 px-1.5 py-0.5 text-[8px] sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[10px]' : 'left-2.5 top-2.5 px-2 py-0.5 text-[10px] sm:left-3 sm:top-3 sm:px-2.5 sm:py-1'}
          `}>
            <Tag size={11} className={isCompact3 || isCompact4 ? 'hidden sm:block' : ''} />
            {product.discountPercentage || `${discount}%`}
          </div>
        )}

        {/* DELIVERY BADGE */}
        {!product.discountPercentage &&
          discount === null &&
          product.deliveryTag && (
            <div className={`
              absolute z-10 rounded-lg bg-emerald-600 font-bold text-white shadow-md
              ${isCompact3 || isCompact4 ? 'hidden sm:block sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[10px]' : 'left-2.5 top-2.5 px-2 py-0.5 text-[10px] sm:left-3 sm:top-3 sm:px-2.5 sm:py-1'}
            `}>
              {product.deliveryTag}
            </div>
          )}

        {/* WISHLIST */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={
            wishlisted ? 'Remove from wishlist' : 'Add to wishlist'
          }
          aria-pressed={wishlisted}
          className={`
            absolute z-20 items-center justify-center rounded-full
            border border-white/70 bg-white/90
            text-slate-500 shadow-md backdrop-blur-md
            transition-all duration-300
            hover:scale-110 hover:text-rose-500
            active:scale-90
            ${isCompact4 ? 'hidden sm:flex sm:right-3 sm:top-3 sm:h-9 sm:w-9' : isCompact3 ? 'flex right-1.5 top-1.5 h-6 w-6 sm:right-3 sm:top-3 sm:h-9 sm:w-9' : 'flex right-2.5 top-2.5 h-8 w-8 sm:right-3 sm:top-3 sm:h-9 sm:w-9'}
          `}
        >
          <Heart
            size={isCompact3 ? 13 : 17}
            className={`sm:w-[17px] sm:h-[17px] transition-all duration-300 ${
              wishlisted
                ? 'fill-rose-500 text-rose-500 scale-110'
                : ''
            }`}
          />
        </button>

        {/* QUICK VIEW */}
        <div className="
          absolute bottom-3 right-3 z-10
          translate-y-3 opacity-0 transition-all duration-300
          group-hover:translate-y-0 group-hover:opacity-100
          hidden sm:block
        ">
          <span className="
            flex items-center gap-1.5 rounded-full
            bg-white/95 px-3 py-2 text-xs font-bold
            text-slate-800 shadow-lg backdrop-blur
          ">
            Quick view <ArrowUpRight size={13} />
          </span>
        </div>
      </div>

      {/* PRODUCT DETAILS */}
      <div className={`flex flex-1 flex-col justify-between ${isCompact4 ? 'p-1.5 sm:p-4' : isCompact3 ? 'p-2 sm:p-4' : 'p-3 sm:p-4'}`}>

        <div>
          {/* STORE */}
          <div className={`
            mb-2 items-center justify-between gap-2
            text-[11px] font-semibold text-slate-500
            ${isCompact3 || isCompact4 ? 'hidden sm:flex' : 'flex'}
          `}>
            {product.storeName && (
              <div className="flex min-w-0 items-center gap-1.5">
                <Store size={14} className="shrink-0 text-emerald-600" />
                <span className="truncate">{product.storeName}</span>
              </div>
            )}

            {product.storeDistance && (
              <div className="flex shrink-0 items-center gap-1">
                <MapPin size={11} />
                <span>{product.storeDistance}</span>
              </div>
            )}
          </div>

          {/* CATEGORY */}
          {product.category && (
            <p className={`
              mb-1 text-[10px] font-bold uppercase
              tracking-widest text-emerald-600
              ${isCompact3 || isCompact4 ? 'hidden sm:block' : 'block'}
            `}>
              {product.category}
            </p>
          )}

          {/* PRODUCT NAME */}
          <h3 className={`
            tracking-tight text-slate-900
            transition-colors duration-200
            group-hover:text-emerald-700
            font-bold
            ${isCompact4 ? 'line-clamp-1 text-[10px] leading-3.5 sm:line-clamp-2 sm:min-h-[40px] sm:text-base sm:leading-5' : isCompact3 ? 'line-clamp-2 min-h-[30px] text-[11px] leading-[15px] sm:min-h-[40px] sm:text-base sm:leading-5' : 'line-clamp-2 min-h-[36px] text-xs leading-4.5 sm:min-h-[40px] sm:text-base sm:leading-5'}
          `}>
            {product.name}
          </h3>

          {/* RATING */}
          {Number(product.rating) > 0 && (
            <div className={`${isCompact3 || isCompact4 ? 'hidden sm:flex' : 'flex'} mt-2 items-center gap-1.5`}>
              <div className="
              flex items-center gap-1 rounded-md
              bg-amber-50 px-1.5 py-1
            ">
              <Star
                size={12}
                className="fill-amber-400 text-amber-400"
              />
              <span className="text-xs font-extrabold text-slate-800">
                {product.rating?.toFixed(1)}
              </span>
              </div>

              {Number(product.reviewsCount) > 0 && (
                <span className="text-[11px] font-medium text-slate-400">
                  {product.reviewsCount?.toLocaleString()} reviews
                </span>
              )}
            </div>
          )}
        </div>

        {/* PRICE & CART */}
        <div className={`
          flex items-center justify-between
          ${isCompact4 ? 'mt-1 pt-1 sm:mt-4 sm:border-t sm:border-slate-100 sm:pt-3' : isCompact3 ? 'mt-2 border-t border-slate-100 pt-1.5 sm:mt-4 sm:pt-3' : 'mt-3 border-t border-slate-100 pt-2.5 sm:mt-4 sm:pt-3'}
        `}>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-1 sm:gap-1.5">
              <span className={`
                font-black tracking-tight text-slate-950
                ${isCompact4 ? 'text-[11px] sm:text-xl' : isCompact3 ? 'text-xs sm:text-xl' : 'text-base sm:text-xl'}
              `}>
                ₹{product.price.toLocaleString('en-IN')}
              </span>

              {product.originalPrice &&
                product.originalPrice > product.price && (
                  <span className={`
                    font-semibold text-slate-400 line-through
                    ${isCompact3 || isCompact4 ? 'hidden sm:inline sm:text-xs' : 'text-[11px] sm:text-xs'}
                  `}>
                    ₹{product.originalPrice.toLocaleString('en-IN')}
                  </span>
                )}
            </div>

            {discount !== null && (
              <p className={`
                mt-0.5 text-[10px] font-bold text-emerald-600
                ${isCompact3 || isCompact4 ? 'hidden sm:block' : 'block'}
              `}>
                You save ₹
                {(product.originalPrice! - product.price).toLocaleString('en-IN')}
              </p>
            )}
          </div>

          {/* ADD TO CART */}
          <button
            type="button"
            onClick={handleAdd}
            disabled={!onAddToCart}
            aria-label="Add to cart"
            className={`
              shrink-0 items-center justify-center rounded-xl text-white
              shadow-md transition-all duration-300
              active:scale-90
              bg-emerald-600 hover:bg-emerald-700 hover:shadow-emerald-600/30 hover:shadow-lg
              disabled:cursor-not-allowed disabled:opacity-50
              ${isCompact4 ? 'hidden sm:flex sm:h-10 sm:w-10' : isCompact3 ? 'flex h-7 w-7 rounded-lg sm:h-10 sm:w-10 sm:rounded-xl' : 'flex h-9 w-9 sm:h-10 sm:w-10'}
            `}
          >
            <ShoppingCart size={isCompact3 ? 14 : 18} className="sm:w-[18px] sm:h-[18px]" />
          </button>
        </div>
      </div>
    </article>
  );
}
