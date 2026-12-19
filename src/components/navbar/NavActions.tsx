'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  MessageSquare,
  Package,
  ShoppingCart,
  Store,
  ChevronDown,
  LogOut,
  Settings,
  Heart,
  LayoutDashboard,
} from 'lucide-react';
import Image from 'next/image';
import NotificationBell from '@/components/shared/NotificationBell';
import { useAuthStore } from '@/lib/store/authStore';
import { logout } from '@/lib/api/auth';

interface NavActionsProps {
  cartCount?: number;
  unreadMessagesCount?: number;
  userName?: string;
  userAvatar?: string;
  onOpenCart?: () => void;
  onOpenOrders?: () => void;
  onOpenMessages?: () => void;
  onOpenSellerModal?: () => void;
  className?: string;
}

export default function NavActions({
  cartCount = 0,
  unreadMessagesCount = 0,
  userName,
  userAvatar,
  onOpenCart,
  onOpenOrders,
  onOpenMessages,
  onOpenSellerModal,
  className = '',
}: NavActionsProps) {
  const router = useRouter();
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const { user, isAuthenticated, clearAuth } = useAuthStore();

  const displayName = userName ?? (user?.name ? user.name.split(' ')[0] : 'Sign In');
  const displayAvatar = user?.avatar_url || userAvatar;
  const canShop = !user || user.role === 'shopper';

  const handleCartClick = () => {
    if (!canShop) return;
    if (onOpenCart) onOpenCart();
    else router.push('/cart');
  };

  const handleOrdersClick = () => {
    if (user?.role === 'seller') {
      router.push('/seller/orders');
      return;
    }
    if (user?.role === 'admin') {
      router.push('/admin/orders');
      return;
    }
    if (onOpenOrders) onOpenOrders();
    else router.push('/orders');
  };

  const handleMessagesClick = () => {
    if (onOpenMessages) onOpenMessages();
    else router.push(user?.role === 'seller' ? '/seller/messages' : '/messages');
  };

  const handleSellerClick = () => {
    if (user?.role === 'seller') {
      router.push('/seller/products');
      return;
    }
    if (onOpenSellerModal) onOpenSellerModal();
    else router.push('/seller/register');
  };

  const handleSignOut = async () => {
    setIsProfileMenuOpen(false);
    const loginPath = user?.role === 'seller'
      ? '/seller/login'
      : user?.role === 'admin'
        ? '/admin/login'
        : '/login';
    await logout();
    clearAuth();
    router.push(loginPath);
  };

  return (
    <div className={`flex items-center gap-1 sm:gap-2 lg:gap-3 shrink-0 ${className}`}>
      {/* Live Notifications */}
      <NotificationBell />

      {/* Messages */}
      {user?.role !== 'admin' && <button
        type="button"
        onClick={handleMessagesClick}
        aria-label="Messages & Support"
        className="relative hidden md:flex p-2 text-gray-700 hover:text-emerald-700 hover:bg-gray-100/80 rounded-xl transition cursor-pointer"
      >
        <MessageSquare className="w-5 h-5 text-gray-700" />
        {unreadMessagesCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-amber-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center ring-2 ring-white">
            {unreadMessagesCount}
          </span>
        )}
      </button>}

      {/* Orders */}
      {user?.role !== 'admin' && <button
        type="button"
        onClick={handleOrdersClick}
        aria-label="Your Orders"
        className="hidden md:flex p-2 text-gray-700 hover:text-emerald-700 hover:bg-gray-100/80 rounded-xl transition cursor-pointer"
      >
        <Package className="w-5 h-5 text-gray-700" />
      </button>}

      {/* Cart */}
      {canShop && <button
        type="button"
        onClick={handleCartClick}
        aria-label="Shopping Cart"
        className="relative p-2 text-gray-700 hover:text-emerald-700 hover:bg-gray-100/80 rounded-xl transition cursor-pointer"
      >
        <ShoppingCart className="w-5 h-5 text-gray-700" />
        {cartCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-[#059669] text-white text-[10px] font-bold rounded-full min-w-4 h-4 px-1 flex items-center justify-center ring-2 ring-white">
            {cartCount}
          </span>
        )}
      </button>}

      {/* Profile Avatar + Dropdown */}
      {isAuthenticated ? (
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
            className="flex items-center gap-2 p-1 pl-1.5 pr-2 rounded-full hover:bg-gray-100 transition cursor-pointer focus:outline-none"
          >
            <div className="relative w-8 h-8 rounded-full overflow-hidden ring-1 ring-emerald-600/30 bg-emerald-100 flex items-center justify-center">
              {displayAvatar ? (
                <Image
                  src={displayAvatar}
                  alt={displayName}
                  width={32}
                  height={32}
                  className="object-cover w-full h-full"
                />
              ) : (
                <span className="text-xs font-bold text-emerald-800">
                  {displayName.slice(0, 1).toUpperCase()}
                </span>
              )}
            </div>
            <span className="text-sm font-semibold text-gray-800 hidden md:inline-block">{displayName}</span>
            <ChevronDown className={`w-3.5 h-3.5 text-gray-500 hidden md:inline-block transition-transform ${isProfileMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {isProfileMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 p-2 z-50 animate-in fade-in zoom-in-95">
              <div className="px-3 py-2 border-b border-gray-100">
                <p className="text-xs text-gray-500">Signed in as ({user?.role})</p>
                <p className="text-sm font-bold text-gray-900 truncate">{user?.name || displayName}</p>
              </div>
              <div className="py-1">
                {user?.role !== 'admin' && (
                  <button
                    type="button"
                    onClick={() => { handleOrdersClick(); setIsProfileMenuOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-800 rounded-lg transition"
                  >
                    <Package className="w-4 h-4 text-gray-400" />
                    <span>{user?.role === 'seller' ? 'Manage orders' : 'My Orders & Tracking'}</span>
                  </button>
                )}
                {user?.role === 'seller' && (
                  <Link
                    href="/seller/products"
                    onClick={() => setIsProfileMenuOpen(false)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-800 rounded-lg transition"
                  >
                    <LayoutDashboard className="w-4 h-4 text-gray-400" />
                    <span>Seller Dashboard</span>
                  </Link>
                )}
                {user?.role === 'admin' && (
                  <Link
                    href="/admin/dashboard"
                    onClick={() => setIsProfileMenuOpen(false)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-800 rounded-lg transition"
                  >
                    <LayoutDashboard className="w-4 h-4 text-gray-400" />
                    <span>Admin Console</span>
                  </Link>
                )}
                {user?.role === 'shopper' && (
                  <Link
                    href="/cart"
                    onClick={() => setIsProfileMenuOpen(false)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-800 rounded-lg transition"
                  >
                    <Heart className="w-4 h-4 text-gray-400" />
                    <span>Cart & Saved Items</span>
                  </Link>
                )}
                {user?.role === 'shopper' && <Link
                  href="/orders"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-800 rounded-lg transition"
                >
                  <Settings className="w-4 h-4 text-gray-400" />
                  <span>Account & Orders</span>
                </Link>}
              </div>
              <div className="pt-1 border-t border-gray-100 space-y-0.5">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2.5 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-rose-500" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <Link
          href="/login"
          className="px-3.5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-bold transition shadow-xs"
        >
          Sign In
        </Link>
      )}

      {/* Sell on Bazaario */}
      {user?.role !== 'admin' && <button
        type="button"
        onClick={handleSellerClick}
        className="hidden lg:flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200/90 hover:border-emerald-500 bg-white hover:bg-emerald-50/50 text-slate-800 hover:text-[#064e3b] active:scale-[0.98] transition font-bold text-xs sm:text-sm shadow-2xs cursor-pointer"
      >
        <Store className="w-4 h-4 text-[#10b981] stroke-[2.2]" />
        <span>{user?.role === 'seller' ? 'Seller Hub' : 'Sell on Bazaario'}</span>
      </button>}
    </div>
  );
}
