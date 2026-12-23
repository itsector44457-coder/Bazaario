
'use client';

import React from 'react';
import CategoryIconCard, { CategoryIconItem } from './CategoryIconCard';

import Fashion from '../Icons/icons/Fashion.png';
import Electronics from '../Icons/icons/Electronics (1).png';
import Footwear from '../Icons/icons/footwear.png';
import Grocery from '../Icons/icons/Grocery.png';
import Home from '../Icons/icons/Home.png';
import Kitchen from '../Icons/icons/kitchen.png';
import More from '../Icons/icons/more.png';
import Pharmacy from '../Icons/icons/pharmacy.png';

export const CATEGORY_ICON_ITEMS: CategoryIconItem[] = [
  {
    id: 'grocery',
    name: 'Grocery',
    image: Grocery,
    bgColor: 'bg-[#d1fae5]',
  },
  {
    id: 'fashion',
    name: 'Fashion',
    image: Fashion,
    bgColor: 'bg-[#fce7f3]',
  },
  {
    id: 'electronics',
    name: 'Electronics',
    image: Electronics,
    bgColor: 'bg-[#e0f2fe]',
  },
  {
    id: 'home',
    name: 'Home',
    image: Home,
    bgColor: 'bg-[#fef3c7]',
  },
  {
    id: 'pharmacy',
    name: 'Pharmacy',
    image: Pharmacy,
    bgColor: 'bg-[#ffe4e6]',
  },
  {
    id: 'footwear',
    name: 'Footwear',
    image: Footwear,
    bgColor: 'bg-[#ede9fe]',
  },
  {
    id: 'kitchen',
    name: 'Kitchen',
    image: Kitchen,
    bgColor: 'bg-[#ffedd5]',
  },
  {
    id: 'more',
    name: 'More',
    image: More,
    bgColor: 'bg-[#f3f4f6]',
  },
];

interface CategoryIconBarProps {
  items?: CategoryIconItem[];
  activeCategoryId?: string;
  onSelectCategory?: (categoryId: string) => void;
  className?: string;
}

export default function CategoryIconBar({
  items = CATEGORY_ICON_ITEMS,
  activeCategoryId = 'grocery',
  onSelectCategory,
  className = '',
}: CategoryIconBarProps) {

  // Remove invalid or undefined category entries
  const validItems = (items ?? []).filter(
    (item): item is CategoryIconItem =>
      Boolean(item && item.id && item.name && item.image)
  );

  return (
    <div className={`w-full select-none sticky top-16 z-30 bg-[#f8fafc] py-2 sm:static sm:bg-transparent sm:py-0 ${className}`}>
      <div className="flex overflow-x-auto no-scrollbar gap-2 pb-1 sm:grid sm:grid-cols-4 sm:overflow-visible sm:pb-0 md:grid-cols-8 sm:gap-3.5">

        {validItems.map((item) => (
          <div key={item.id} className="shrink-0 w-[76px] sm:w-auto">
            <CategoryIconCard
              item={item}
              isActive={activeCategoryId === item.id}
              onClick={onSelectCategory}
            />
          </div>
        ))}

      </div>
    </div>
  );
}

export { default as CategoryIconCard } from './CategoryIconCard';
