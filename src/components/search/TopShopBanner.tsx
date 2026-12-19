'use client';

import React from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Store } from 'lucide-react';

interface TopShopBannerProps {
  categoryKeyword?: string;
  shopName?: string;
  verified?: boolean;
  stockCountText?: string;
  rating?: number;
  distance?: string;
  deliveryTime?: string;
  image?: string;
  onVisitShop?: () => void;
  className?: string;
}

export default function TopShopBanner({
  categoryKeyword = '',
  shopName = '',
  verified = false,
  stockCountText = '',
  rating,
  distance = '',
  deliveryTime = '',
  image,
  onVisitShop,
  className = '',
}: TopShopBannerProps) {
  const router = useRouter();

  if (!shopName) return null;

  const metaParts = [
    stockCountText,
    rating && rating > 0 ? `${rating.toFixed(1)}★` : '',
    distance,
    deliveryTime,
  ].filter(Boolean);

  const handleVisit = () => {
    if (onVisitShop) {
      onVisitShop();
    } else {
      router.push('/shop');
    }
  };

  return (
    <div
      className={`w-full bg-[#084c37] rounded-2xl p-4 sm:p-5 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm select-none ${className}`}
    >
      <div className="flex items-center gap-4">
        {/* Shop Image Thumbnail */}
        <div className="relative w-20 h-16 sm:w-24 sm:h-20 rounded-xl overflow-hidden shrink-0 border border-emerald-700/60 shadow-xs bg-emerald-900/60 flex items-center justify-center">
          {image ? (
            <Image
              src={image}
              alt={shopName}
              fill
              className="object-cover"
            />
          ) : (
            <Store className="w-7 h-7 text-emerald-300" aria-hidden="true" />
          )}
        </div>

        {/* Shop Information */}
        <div className="space-y-0.5">
          <p className="text-[11px] sm:text-xs font-black tracking-wider uppercase text-[#fbbf24]">
            {categoryKeyword ? `TOP SHOP FOR ${categoryKeyword}` : 'FEATURED LOCAL SHOP'}
          </p>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base sm:text-xl font-bold tracking-tight text-white">
              {shopName}
            </h3>
            {verified && (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 fill-emerald-400/20" />
            )}
          </div>
          {metaParts.length > 0 && (
            <p className="text-xs sm:text-sm text-emerald-100 font-medium">
              {metaParts.join(' · ')}
            </p>
          )}
        </div>
      </div>

      {/* Right: Visit Shop Button */}
      <button
        type="button"
        onClick={handleVisit}
        className="w-full sm:w-auto bg-white hover:bg-emerald-50 active:scale-95 text-[#084c37] font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl transition shadow-xs cursor-pointer text-center"
      >
        Visit shop
      </button>
    </div>
  );
}

