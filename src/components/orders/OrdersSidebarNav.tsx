'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  Package,
  Heart,
  MessageSquare,
  Store,
  MapPin,
  CreditCard,
  Settings,
} from 'lucide-react';
import { logout } from '@/lib/api/auth';
import { useAuthStore } from '@/lib/store/authStore';

export type OrdersNavSection =
  | 'orders'
  | 'wishlist'
  | 'messages'
  | 'followed-shops'
  | 'addresses'
  | 'payment-methods'
  | 'settings';

interface OrdersSidebarNavProps {
  activeSection?: OrdersNavSection;
  wishlistCount?: number;
  unreadMessages?: number;
  onSelectSection?: (section: OrdersNavSection) => void;
  className?: string;
}

export default function OrdersSidebarNav({
  activeSection = 'orders',
  wishlistCount = 0,
  unreadMessages = 0,
  onSelectSection,
  className = '',
}: OrdersSidebarNavProps) {
  const router = useRouter();
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const navItems: {
    id: OrdersNavSection;
    label: string;
    icon: typeof Package;
    badge?: number;
    navigateTo?: string;
  }[] = [
    { id: 'orders', label: 'My Orders', icon: Package, navigateTo: '/orders' },
    { id: 'wishlist', label: 'Wishlist', icon: Heart, badge: wishlistCount },
    { id: 'messages', label: 'Messages', icon: MessageSquare, badge: unreadMessages, navigateTo: '/messages' },
    { id: 'followed-shops', label: 'Your shops', icon: Store },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'payment-methods', label: 'Payment methods', icon: CreditCard },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      clearAuth();
      router.push('/login');
    }
  };

  return (
    <nav
      className={`w-full bg-white rounded-3xl border border-gray-100 p-3 shadow-2xs select-none space-y-1 ${className}`}
    >
      {navItems.map((item) => {
        const isActive = activeSection === item.id;
        const IconComponent = item.icon;
        const badgeValue = item.badge ?? 0;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              if (item.navigateTo) {
                router.push(item.navigateTo);
              } else if (onSelectSection) {
                onSelectSection(item.id);
              }
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition cursor-pointer ${
              isActive
                ? 'bg-[#e8f7f0] text-[#064e3b]'
                : 'text-gray-600 hover:text-gray-950 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center gap-3">
              <IconComponent
                className={`w-4 h-4 stroke-[2] ${
                  isActive ? 'text-[#059669]' : 'text-gray-400'
                }`}
              />
              <span>{item.label}</span>
            </div>

            {item.id === 'messages' && badgeValue > 0 ? (
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#f59e0b] text-white">
                {badgeValue}
              </span>
            ) : item.id === 'wishlist' && badgeValue > 0 ? (
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500">
                {badgeValue}
              </span>
            ) : null}
          </button>
        );
      })}

      {/* Log out item */}
      <div className="pt-2 border-t border-gray-100 mt-2">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-red-500 hover:bg-red-50/50 transition cursor-pointer"
        >
          <svg
            className="w-4 h-4 stroke-[2] text-red-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          <span>Log out</span>
        </button>
      </div>
    </nav>
  );
}
