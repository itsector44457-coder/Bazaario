'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export interface SellerProductItem {
  id: string;
  name: string;
  price: number;
  image?: string;
  bgColor?: string;
}

interface MoreFromSellerProps {
  shopId?: string;
  sellerName?: string;
  products?: SellerProductItem[];
  onSelectProduct?: (product: SellerProductItem) => void;
  onVisitStore?: () => void;
  className?: string;
}

export default function MoreFromSeller({
  shopId,
  sellerName,
  products = [],
  onSelectProduct,
  onVisitStore,
  className = '',
}: MoreFromSellerProps) {
  if (products.length === 0) return null;

  return (
    <div className={`w-full space-y-4 select-none ${className}`}>
      {/* 1. Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-950 tracking-tight">
          More from {sellerName || 'this seller'}
        </h2>
        {onVisitStore ? (
          <button
            type="button"
            onClick={onVisitStore}
            className="flex items-center gap-1 text-xs sm:text-sm font-bold text-[#059669] hover:underline cursor-pointer"
          >
            <span>Visit store</span>
            <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        ) : (
          <Link
            href={shopId ? `/shop?id=${encodeURIComponent(shopId)}` : '/shop'}
            className="flex items-center gap-1 text-xs sm:text-sm font-bold text-[#059669] hover:underline cursor-pointer"
          >
            <span>Visit store</span>
            <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </Link>
        )}
      </div>

      {/* 2. Grid of seller's other products */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {products.map((prod) => (
          <div
            key={prod.id}
            onClick={() => onSelectProduct?.(prod)}
            className="group bg-white rounded-2xl border border-gray-100 hover:border-emerald-500/40 hover:shadow-md transition-all duration-300 overflow-hidden cursor-pointer flex flex-col justify-between"
          >
            <div
              className="relative h-44 sm:h-48 w-full overflow-hidden flex items-center justify-center p-4 transition-colors"
              style={{ backgroundColor: prod.bgColor || '#f3f6f3' }}
            >
              {prod.image ? (
                <Image
                  src={prod.image}
                  alt={prod.name}
                  fill
                  className="object-contain p-2 group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <span className="text-xs font-black text-[#064e3b]">BZ</span>
              )}
            </div>

            <div className="p-3.5 space-y-1">
              <h3 className="font-bold text-gray-900 text-xs sm:text-sm line-clamp-1 group-hover:text-[#084c37] transition">
                {prod.name}
              </h3>
              <p className="text-sm sm:text-base font-extrabold text-gray-950">
                ₹{prod.price.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
