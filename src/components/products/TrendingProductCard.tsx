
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

interface TrendingProductCardProps {
  product: TrendingProductItem;
  onAddToCart?: (product: TrendingProductItem) => void;
  onToggleWishlist?: (id: string) => void;
  onClick?: (product: TrendingProductItem) => void;
  className?: string;
}

export default function TrendingProductCard({
  product,
  onAddToCart,
  onToggleWishlist,
  onClick,
  className = '',
}: TrendingProductCardProps) {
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
        rounded-[24px] border border-slate-200/80 bg-white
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
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-50">

        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="
              object-cover transition-transform duration-700
              ease-out group-hover:scale-110
            "
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-slate-300">
            <Package size={36} aria-hidden="true" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-white/10 pointer-events-none" />

        {/* DISCOUNT BADGE */}
        {(product.discountPercentage || discount !== null) && (
          <div className="
            absolute left-3 top-3 z-10 flex items-center gap-1
            rounded-lg bg-amber-400 px-2.5 py-1
            text-[10px] font-extrabold uppercase tracking-wide
            text-slate-950 shadow-md
          ">
            <Tag size={11} />
            {product.discountPercentage || `${discount}% OFF`}
          </div>
        )}

        {/* DELIVERY BADGE */}
        {!product.discountPercentage &&
          discount === null &&
          product.deliveryTag && (
            <div className="
              absolute left-3 top-3 z-10 rounded-lg
              bg-emerald-600 px-2.5 py-1 text-[10px]
              font-bold text-white shadow-md
            ">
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
          className="
            absolute right-3 top-3 z-20 flex h-9 w-9
            items-center justify-center rounded-full
            border border-white/70 bg-white/90
            text-slate-500 shadow-md backdrop-blur-md
            transition-all duration-300
            hover:scale-110 hover:text-rose-500
            active:scale-90
          "
        >
          <Heart
            size={17}
            className={`transition-all duration-300 ${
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
      <div className="flex flex-1 flex-col justify-between p-4">

        <div>
          {/* STORE */}
          <div className="
            mb-2 flex items-center justify-between gap-2
            text-[11px] font-semibold text-slate-500
          ">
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
            <p className="
              mb-1 text-[10px] font-bold uppercase
              tracking-widest text-emerald-600
            ">
              {product.category}
            </p>
          )}

          {/* PRODUCT NAME */}
          <h3 className="
            line-clamp-2 min-h-[40px]
            text-sm font-bold leading-5
            tracking-tight text-slate-900
            transition-colors duration-200
            group-hover:text-emerald-700
            sm:text-base
          ">
            {product.name}
          </h3>

          {/* RATING */}
          {Number(product.rating) > 0 && (
            <div className="mt-2 flex items-center gap-1.5">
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
        <div className="
          mt-4 flex items-center justify-between
          border-t border-slate-100 pt-3
        ">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="
                text-lg font-black tracking-tight
                text-slate-950 sm:text-xl
              ">
                ₹{product.price.toLocaleString('en-IN')}
              </span>

              {product.originalPrice &&
                product.originalPrice > product.price && (
                  <span className="
                    text-xs font-semibold text-slate-400
                    line-through
                  ">
                    ₹{product.originalPrice.toLocaleString('en-IN')}
                  </span>
                )}
            </div>

            {discount !== null && (
              <p className="
                mt-0.5 text-[10px] font-bold
                text-emerald-600
              ">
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
              flex h-10 w-10 shrink-0 items-center
              justify-center rounded-xl text-white
              shadow-md transition-all duration-300
              active:scale-90
              bg-emerald-600 hover:bg-emerald-700 hover:shadow-emerald-600/30 hover:shadow-lg
              disabled:cursor-not-allowed disabled:opacity-50
            `}
          >
            <ShoppingCart size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}
