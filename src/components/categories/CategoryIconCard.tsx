
'use client';

import React from 'react';
import Image, { StaticImageData } from 'next/image';

export interface CategoryIconItem {
  id: string;
  name: string;
  image: StaticImageData;
  bgColor: string;
}

interface CategoryIconCardProps {
  item: CategoryIconItem;
  isActive: boolean;
  onClick?: (categoryId: string) => void;
}

export default function CategoryIconCard({
  item,
  isActive,
  onClick,
}: CategoryIconCardProps) {

  if (!item) return null;

  return (
    <button
      type="button"
      onClick={() => onClick?.(item.id)}
      aria-label={`Select ${item.name}`}
      aria-pressed={isActive}
      className={`
        group w-full flex flex-col items-center justify-center
        rounded-xl sm:rounded-2xl p-2 sm:p-3
        transition-all duration-300
        hover:-translate-y-1 hover:shadow-md
        ${item.bgColor}
        ${isActive ? 'ring-2 ring-green-600 shadow-md' : ''}
      `}
    >
      <div className="relative w-10 h-10 sm:w-14 sm:h-14 mb-1 sm:mb-2">
        <Image
          src={item.image}
          alt={item.name}
          width={64}
          height={64}
          className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-110"
        />
      </div>

      <span className="text-[11px] sm:text-sm font-semibold text-gray-800 whitespace-nowrap">
        {item.name}
      </span>
    </button>
  );
}
