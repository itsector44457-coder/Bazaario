
'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Menu,
  Zap,
  ShoppingBasket,
  Shirt,
  Smartphone,
  Home,
  HeartPulse,
  Footprints,
  BookOpen,
  Sparkles,
  ChevronRight,
  Store,
  X,
  ArrowUpRight,
} from 'lucide-react';

export interface CategoryItem {
  id: string;
  name: string;
  href?: string;
  icon?: React.ElementType;
  badge?: string;
  subcategories?: string[];
}

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  {
    id: 'grocery',
    name: 'Grocery',
    icon: ShoppingBasket,
    subcategories: [
      'Fresh Fruits & Veggies',
      'Dairy & Eggs',
      'Atta, Rice & Dals',
      'Snacks & Munchies',
      'Spices & Oils',
    ],
  },
  {
    id: 'fashion',
    name: 'Fashion',
    icon: Shirt,
    subcategories: [
      "Men's Wear",
      "Women's Ethnic",
      'Streetwear & Denim',
      'Winterwear',
      'Handcrafted Silk',
    ],
  },
  {
    id: 'electronics',
    name: 'Electronics',
    icon: Smartphone,
    subcategories: [
      'Smartphones & Accessories',
      'Headphones & Audio',
      'Smartwatches',
      'Laptops & Chargers',
      'Home Appliances',
    ],
  },
  {
    id: 'home-kitchen',
    name: 'Home & Kitchen',
    icon: Home,
    subcategories: [
      'Cookware & Serveware',
      'Storage & Containers',
      'Decor & Lighting',
      'Bedsheets & Curtains',
    ],
  },
  {
    id: 'pharmacy-beauty',
    name: 'Pharmacy & Beauty',
    icon: HeartPulse,
    subcategories: [
      'Ayurvedic & Wellness',
      'Skin Care & Sunscreen',
      'Hair Care',
      'First Aid & Essentials',
    ],
  },
  {
    id: 'footwear',
    name: 'Footwear',
    icon: Footprints,
    subcategories: [
      'Sneakers & Casuals',
      'Formal Leather Shoes',
      'Sandals & Slides',
      'Traditional Mojris',
    ],
  },
  {
    id: 'stationery',
    name: 'Stationery',
    icon: BookOpen,
    subcategories: [
      'Notebooks & Journals',
      'Art & Craft Supplies',
      'Premium Pens',
      'Desk Organizers',
    ],
  },
];

interface CategoryNavProps {
  categories?: CategoryItem[];
  selectedCategory?: string;
  onSelectCategory?: (categoryId: string) => void;
  onSelectSubcategory?: (
    categoryId: string,
    subcategory: string
  ) => void;
  deliveryPromoText?: string;
  className?: string;
}

export default function CategoryNav({
  categories = DEFAULT_CATEGORIES,
  selectedCategory,
  onSelectCategory,
  onSelectSubcategory,
  deliveryPromoText = 'Same-day delivery from local shops',
  className = '',
}: CategoryNavProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeCategoryId, setActiveCategoryId] = useState(
    selectedCategory || categories[0]?.id || ''
  );

  const dropdownRef = useRef<HTMLDivElement>(null);

  const activeCategory =
    categories.find((cat) => cat.id === activeCategoryId) ||
    categories[0];

  useEffect(() => {
    if (selectedCategory) {
      setActiveCategoryId(selectedCategory);
    }
  }, [selectedCategory]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleCategoryClick = (id: string) => {
    setActiveCategoryId(id);
    onSelectCategory?.(id);
    setIsOpen(false);
  };

  const handleSubcategoryClick = (
    categoryId: string,
    subcategory: string
  ) => {
    onSelectSubcategory?.(categoryId, subcategory);
    onSelectCategory?.(categoryId);
    setIsOpen(false);
  };

  return (
    <nav
      aria-label="Main category navigation"
      className={`relative z-40 w-full border-b border-gray-100 bg-white/95 shadow-sm backdrop-blur-xl ${className}`}
    >
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex h-11 sm:h-14 items-center justify-between gap-2 sm:gap-4">

          {/* Left Navigation */}
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4">

            {/* All Categories */}
            <div className="relative shrink-0" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-expanded={isOpen}
                aria-haspopup="true"
                aria-controls="category-mega-menu"
                className={`group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-all duration-200 sm:text-sm ${
                  isOpen
                    ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                    : 'text-gray-800 hover:bg-gray-50'
                }`}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-sm shadow-emerald-200 transition-transform group-hover:scale-105">
                  {isOpen ? (
                    <X className="h-4 w-4" />
                  ) : (
                    <Menu className="h-4 w-4" />
                  )}
                </span>

                <span className="hidden whitespace-nowrap sm:inline">
                  All Categories
                </span>

                <ChevronRight
                  className={`hidden h-3.5 w-3.5 transition-transform sm:block ${
                    isOpen ? 'rotate-90' : 'rotate-0'
                  }`}
                />
              </button>

              {/* Mega Menu */}
              {isOpen && (
                <div
                  id="category-mega-menu"
                  className="absolute left-0 top-full z-50 mt-3 w-[min(92vw,680px)] overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl shadow-gray-900/10 animate-in fade-in slide-in-from-top-2 duration-200"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr]">

                    {/* Category List */}
                    <div className="border-b border-gray-100 bg-gray-50/70 p-3 sm:border-b-0 sm:border-r">
                      <div className="px-2 pb-3 pt-1">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">
                          Explore
                        </p>
                        <h3 className="mt-1 text-sm font-bold text-gray-900">
                          All Departments
                        </h3>
                      </div>

                      <div className="flex gap-1 overflow-x-auto pb-1 sm:flex-col sm:overflow-visible">
                        {categories.map((cat) => {
                          const Icon = cat.icon || Sparkles;
                          const isActive =
                            activeCategory?.id === cat.id;

                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onMouseEnter={() =>
                                setActiveCategoryId(cat.id)
                              }
                              onFocus={() =>
                                setActiveCategoryId(cat.id)
                              }
                              onClick={() => {
                                if (!cat.subcategories?.length) {
                                  handleCategoryClick(cat.id);
                                } else {
                                  setActiveCategoryId(cat.id);
                                }
                              }}
                              className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs transition-all sm:w-full ${
                                isActive
                                  ? 'bg-white font-bold text-emerald-800 shadow-sm ring-1 ring-emerald-100'
                                  : 'text-gray-600 hover:bg-white hover:text-gray-900'
                              }`}
                            >
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                                  isActive
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-gray-100 text-gray-500'
                                }`}
                              >
                                <Icon className="h-4 w-4" />
                              </span>

                              <span className="whitespace-nowrap sm:whitespace-normal">
                                {cat.name}
                              </span>

                              {cat.badge && (
                                <span className="hidden rounded-full bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 sm:inline">
                                  {cat.badge}
                                </span>
                              )}

                              <ChevronRight className="ml-auto hidden h-3.5 w-3.5 sm:block" />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Subcategories */}
                    <div className="min-w-0 p-4 sm:p-5">
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">
                            Browse department
                          </p>
                          <h3 className="mt-1 text-base font-bold text-gray-950">
                            {activeCategory?.name || 'Categories'}
                          </h3>
                        </div>

                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                          {activeCategory?.icon ? (
                            React.createElement(activeCategory.icon, {
                              className: 'h-5 w-5',
                            })
                          ) : (
                            <Sparkles className="h-5 w-5" />
                          )}
                        </span>
                      </div>

                      {activeCategory?.subcategories?.length ? (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {activeCategory.subcategories.map((sub) => (
                            <button
                              key={sub}
                              type="button"
                              onClick={() =>
                                handleSubcategoryClick(
                                  activeCategory.id,
                                  sub
                                )
                              }
                              className="group flex items-center justify-between gap-2 rounded-xl border border-gray-100 px-3 py-3 text-left text-xs font-medium text-gray-600 transition-all hover:border-emerald-100 hover:bg-emerald-50/70 hover:text-emerald-800"
                            >
                              <span>{sub}</span>
                              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-gray-300 transition group-hover:text-emerald-600" />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="rounded-xl bg-gray-50 p-4 text-xs text-gray-500">
                          No subcategories available.
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          activeCategory &&
                          handleCategoryClick(activeCategory.id)
                        }
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-xs font-bold text-white transition hover:bg-emerald-800"
                      >
                        Explore {activeCategory?.name}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Mega Menu Footer */}
                  <div className="flex items-center gap-2 border-t border-gray-100 bg-gray-50/80 px-4 py-3">
                    <Store className="h-4 w-4 shrink-0 text-emerald-600" />
                    <p className="text-[11px] text-gray-500">
                      Discover products from local stores in your area.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Desktop / Tablet Category Pills */}
            <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat.id;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryClick(cat.id)}
                    aria-pressed={isSelected}
                    className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-semibold transition-all duration-200 sm:text-[13px] ${
                      isSelected
                        ? 'bg-emerald-800 text-white shadow-sm shadow-emerald-900/10'
                        : 'text-gray-600 hover:bg-emerald-50 hover:text-emerald-800'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Delivery Promo */}
          <div className="hidden shrink-0 items-center gap-2 rounded-full border border-amber-200/70 bg-amber-50 px-3 py-2 xl:flex">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100">
              <Zap className="h-3.5 w-3.5 fill-amber-500 text-amber-600" />
            </span>

            <span className="whitespace-nowrap text-[11px] font-bold text-amber-800">
              {deliveryPromoText}
            </span>
          </div>
        </div>
      </div>
    </nav>
  );
}
