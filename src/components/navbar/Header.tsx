'use client';

import React from 'react';
import { Menu } from 'lucide-react';
import Logo from './Logo';
import LocationSelector from './LocationSelector';
import SearchBar from './SearchBar';
import NavActions from './NavActions';
import { useAuthStore } from '@/lib/store/authStore';
import { useMarketplaceCart } from '@/lib/hooks/useCart';
import { useLocationStore } from '@/lib/store/locationStore';
import { useConversations } from '@/lib/hooks/useMessages';

export interface HeaderProps {
  cartCount?: number;
  unreadMessagesCount?: number;
  userName?: string;
  userAvatar?: string;
  currentLocation?: string;
  onLocationChange?: (location: string) => void;
  onSearch?: (query: string) => void;
  initialSearchQuery?: string;
  onOpenCart?: () => void;
  onOpenOrders?: () => void;
  onOpenMessages?: () => void;
  onOpenSellerModal?: () => void;
  /** Mobile hamburger — categories drawer kholta hai (sirf mobile par dikhta hai) */
  onOpenCategories?: () => void;
  className?: string;
}

export default function Header({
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
  className = '',
}: HeaderProps) {
  const user = useAuthStore((s) => s.user);
  const { totalCount } = useMarketplaceCart();
  const { location, setLocation, setResolvedLocation } = useLocationStore();
  const { data: conversations } = useConversations();

  const liveUnread =
    unreadMessagesCount ??
    (conversations?.reduce((sum, c) => sum + (Number(c.unread_count) || 0), 0) ?? 0);

  const resolvedCartCount = cartCount ?? totalCount;
  const resolvedUserName = userName ?? (user?.name ? user.name.split(' ')[0] : 'Sign In');
  const resolvedAvatar = userAvatar ?? user?.avatar_url;
  const resolvedLocation = currentLocation ?? location;
  const handleLocationChange = onLocationChange ?? setLocation;

  return (
    <header className={`w-full bg-white border-b border-gray-100 ${className}`}>
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 2xl:px-12">
        {/* Main row */}
        <div className="flex items-center justify-between h-14 sm:h-20 gap-2 sm:gap-4 lg:gap-6">
          {/* Left: Hamburger (mobile) + Logo */}
          <div className="flex items-center gap-3 lg:gap-8 shrink-0">
            {onOpenCategories && (
              <button
                type="button"
                onClick={onOpenCategories}
                aria-label="Open categories menu"
                className="-ml-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 active:bg-slate-200 sm:hidden"
              >
                <Menu className="h-6 w-6" />
              </button>
            )}
            <Logo />
            <div className="hidden sm:block border-l border-gray-200 h-8" />
            <LocationSelector
              currentLocation={resolvedLocation}
              onLocationChange={handleLocationChange}
              onResolvedLocation={setResolvedLocation}
              className="hidden sm:block"
            />
          </div>

          {/* Center: Search Bar – hidden on mobile (shown below) */}
          <div className="hidden sm:flex flex-1 justify-center max-w-2xl px-2">
            <SearchBar initialQuery={initialSearchQuery} onSearch={onSearch} />
          </div>

          {/* Right: Actions */}
          <NavActions
            cartCount={resolvedCartCount}
            unreadMessagesCount={liveUnread}
            userName={resolvedUserName}
            userAvatar={resolvedAvatar}
            onOpenCart={onOpenCart}
            onOpenOrders={onOpenOrders}
            onOpenMessages={onOpenMessages}
            onOpenSellerModal={onOpenSellerModal}
          />
        </div>

        {/* Mobile: full-width search row */}
        <div className="sm:hidden pb-2 pt-0">
          <SearchBar initialQuery={initialSearchQuery} onSearch={onSearch} />
        </div>

        {/* Mobile: compact location bar */}
        <div className="sm:hidden pb-1.5 flex items-center gap-2 border-t border-gray-100 pt-1.5">
          <LocationSelector
            currentLocation={resolvedLocation}
            onLocationChange={handleLocationChange}
            onResolvedLocation={setResolvedLocation}
          />
        </div>
      </div>
    </header>
  );
}
