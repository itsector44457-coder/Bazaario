
'use client';

import React from 'react';
import {
  ShoppingBag,
  Tag,
  Store,
  Star,
} from 'lucide-react';

export type ShopTabType =
  | 'products'
  | 'offers'
  | 'about'
  | 'reviews';

interface ShopTabsNavProps {
  activeTab?: ShopTabType;
  productsCount?: number;
  offersCount?: number;
  reviewsCount?: string;
  onTabChange?: (tab: ShopTabType) => void;
  className?: string;
}

export default function ShopTabsNav({
  activeTab = 'products',
  productsCount = 185,
  offersCount = 4,
  reviewsCount = '1.2k',
  onTabChange,
  className = '',
}: ShopTabsNavProps) {

  const tabs: {
    id: ShopTabType;
    label: string;
    count?: number | string;
    icon: React.ElementType;
  }[] = [
    {
      id: 'products',
      label: 'Products',
      count: productsCount,
      icon: ShoppingBag,
    },
    {
      id: 'offers',
      label: 'Offers',
      count: offersCount,
      icon: Tag,
    },
    {
      id: 'about',
      label: 'About',
      icon: Store,
    },
    {
      id: 'reviews',
      label: 'Reviews',
      count: reviewsCount,
      icon: Star,
    },
  ];

  return (
    <nav
      aria-label="Shop navigation"
      className={`w-full ${className}`}
    >
      <div className="
        relative flex items-center gap-1
        overflow-x-auto overscroll-x-contain
        border-b border-slate-200/80
        scrollbar-hide
      ">
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange?.(tab.id)}
              aria-current={isSelected ? 'page' : undefined}
              className={`
                group relative flex shrink-0
                items-center justify-center gap-2
                whitespace-nowrap px-4 py-4
                text-xs font-bold sm:px-5 sm:text-sm
                transition-all duration-300
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-inset
                focus-visible:ring-emerald-500
                ${
                  isSelected
                    ? 'text-emerald-700'
                    : 'text-slate-500 hover:text-slate-900'
                }
              `}
            >
              {/* ICON */}
              <Icon
                size={17}
                strokeWidth={isSelected ? 2.5 : 1.8}
                className={`
                  transition-all duration-300
                  ${
                    isSelected
                      ? 'text-emerald-600'
                      : 'text-slate-400 group-hover:text-slate-700'
                  }
                `}
              />

              {/* LABEL */}
              <span>{tab.label}</span>

              {/* COUNT BADGE */}
              {tab.count !== undefined && (
                <span
                  className={`
                    rounded-md px-1.5 py-0.5
                    text-[10px] font-extrabold
                    transition-all duration-300
                    ${
                      isSelected
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200'
                    }
                  `}
                >
                  {tab.count}
                </span>
              )}

              {/* ACTIVE INDICATOR */}
              <span
                className={`
                  absolute bottom-0 left-3 right-3
                  h-[3px] rounded-t-full
                  bg-emerald-600
                  transition-all duration-300
                  ${
                    isSelected
                      ? 'scale-x-100 opacity-100'
                      : 'scale-x-0 opacity-0'
                  }
                `}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
