'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Heart, Share2, Check } from 'lucide-react';

export interface GalleryMediaItem {
  id: string;
  type: 'image' | 'video';
  src: string;
  alt: string;
}

interface ProductGalleryProps {
  discountText?: string;
  mediaItems?: GalleryMediaItem[];
  className?: string;
}

export default function ProductGallery({
  discountText,
  mediaItems = [],
  className = '',
}: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const activeMedia = mediaItems[activeIndex] || mediaItems[0];

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    }
  };

  return (
    <div className={`w-full space-y-4 select-none ${className}`}>
      {/* 1. Main Display Area */}
      <div className="relative w-full h-[380px] sm:h-[450px] bg-[#edf5f0] rounded-3xl overflow-hidden flex items-center justify-center p-6 border border-emerald-900/5 shadow-2xs">
        {discountText && (
          <span className="absolute top-4 left-4 bg-[#f59e0b] text-gray-950 text-xs font-black px-2.5 py-1 rounded-lg shadow-xs z-10 tracking-wide">
            {discountText}
          </span>
        )}

        <div className="absolute top-4 right-4 flex flex-col gap-2 z-10">
          <button
            type="button"
            onClick={() => setIsWishlisted(!isWishlisted)}
            className="w-9 h-9 rounded-full bg-white/95 backdrop-blur-xs flex items-center justify-center shadow-xs text-gray-600 hover:scale-105 active:scale-95 transition cursor-pointer"
            aria-label="Save to Wishlist"
          >
            <Heart
              className={`w-4 h-4 transition ${
                isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-gray-500 stroke-[2.2]'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="w-9 h-9 rounded-full bg-white/95 backdrop-blur-xs flex items-center justify-center shadow-xs text-gray-600 hover:text-emerald-700 hover:scale-105 active:scale-95 transition cursor-pointer relative"
            aria-label="Share product"
          >
            {linkCopied ? (
              <Check className="w-4 h-4 text-[#059669] stroke-[2.5]" />
            ) : (
              <Share2 className="w-4 h-4 stroke-[2.2]" />
            )}
          </button>
        </div>

        {activeMedia ? (
          <div className="relative w-full h-full flex items-center justify-center">
            <Image
              src={activeMedia.src}
              alt={activeMedia.alt}
              fill
              priority
              className="object-contain p-4 drop-shadow-md hover:scale-105 transition-transform duration-500"
            />
          </div>
        ) : (
          <div className="text-center space-y-2">
            <div className="relative w-16 h-20 mx-auto opacity-80">
              <Image src="/Images/logo-cropped.png" alt="Bazaario" fill className="object-contain" />
            </div>
            <p className="text-xs font-bold text-gray-500">Seller photos coming soon</p>
          </div>
        )}
      </div>

      {/* 2. Thumbnail Strip */}
      {mediaItems.length > 0 && (
        <div className="grid grid-cols-4 gap-3">
          {mediaItems.map((item, index) => {
            const isSelected = activeIndex === index;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                className={`relative h-20 sm:h-24 rounded-2xl bg-[#edf5f0] p-1.5 overflow-hidden transition cursor-pointer border-2 ${
                  isSelected
                    ? 'border-emerald-600 shadow-xs'
                    : 'border-transparent hover:border-gray-200 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="relative w-full h-full">
                  <Image src={item.src} alt={item.alt} fill className="object-contain p-1" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
