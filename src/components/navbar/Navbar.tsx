'use client';

import React, { useMemo } from 'react';
import Header, { HeaderProps } from './Header';
import CategoryNav, { CategoryItem, DEFAULT_CATEGORIES } from './CategoryNav';
import { useCategories } from '@/lib/hooks/useCategories';

export interface NavbarProps extends HeaderProps {
  categories?: CategoryItem[];
  selectedCategory?: string;
  onSelectCategory?: (categoryId: string) => void;
  deliveryPromoText?: string;
}

export default function Navbar({
  // Header props
  cartCount,
  unreadMessagesCount,
  userName,
  userAvatar,
  currentLocation,
  onLocationChange,
  onSearch,
  initialSearchQuery,
  onOpenCart,
  onOpenOrders,
  onOpenMessages,
  onOpenSellerModal,
  onOpenCategories,
  // CategoryNav props
  categories,
  selectedCategory,
  onSelectCategory,
  deliveryPromoText,
  className = '',
}: NavbarProps) {
  const { data: apiCategories } = useCategories();

  const resolvedCategories = useMemo<CategoryItem[]>(() => {
    if (categories) return categories;
    if (apiCategories && apiCategories.length > 0) {
      return [
        { id: 'all', name: 'All' },
        ...apiCategories.map((c) => ({
          id: c.slug || c.id,
          name: c.name,
        })),
      ];
    }
    return DEFAULT_CATEGORIES;
  }, [categories, apiCategories]);

  return (
    <div className={`relative md:sticky md:top-0 z-40 bg-white shadow-xs ${className}`}>
      {/* 1. Main Header */}
      <Header
        cartCount={cartCount}
        unreadMessagesCount={unreadMessagesCount}
        userName={userName}
        userAvatar={userAvatar}
        currentLocation={currentLocation}
        onLocationChange={onLocationChange}
        onSearch={onSearch}
        initialSearchQuery={initialSearchQuery}
        onOpenCart={onOpenCart}
        onOpenOrders={onOpenOrders}
        onOpenMessages={onOpenMessages}
        onOpenSellerModal={onOpenSellerModal}
        onOpenCategories={onOpenCategories}
      />

      {/* 2. Sub-Category Navigation */}
      <CategoryNav
        categories={resolvedCategories}
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
        deliveryPromoText={deliveryPromoText}
      />
    </div>
  );
}

// Re-export modular components for direct independent usage
export { default as Logo } from './Logo';
export { default as LocationSelector } from './LocationSelector';
export { default as SearchBar } from './SearchBar';
export { default as NavActions } from './NavActions';
export { default as Header } from './Header';
export { default as CategoryNav, DEFAULT_CATEGORIES } from './CategoryNav';
