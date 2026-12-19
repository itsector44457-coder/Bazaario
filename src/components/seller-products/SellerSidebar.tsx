'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Boxes,
  PlusCircle,
  MessageSquare,
  Wallet,
  Settings,
  ExternalLink,
  LogOut,
  Store,
  X,
} from 'lucide-react';
import { useSellerSettings } from '@/lib/hooks/useSeller';
import { useAuthStore } from '@/lib/store/authStore';
import { logout } from '@/lib/api/auth';

interface SellerSidebarProps {
  activeTab?: string;
  onSelectTab?: (tab: string) => void;
  onAddProductClick?: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
  className?: string;
}

interface SellerNavItem {
  id: string;
  label: string;
  icon: React.ElementType;
  href?: string;
  badge?: number;
  onClick?: () => void;
}

export default function SellerSidebar({
  activeTab,
  onSelectTab,
  onAddProductClick,
  isOpenMobile = false,
  onCloseMobile,
  className = '',
}: SellerSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const shopQuery = useSellerSettings();
  const shop = shopQuery.data;
  const clearAuth = useAuthStore((state) => state.clearAuth);

  const handleLogout = async () => {
    await logout();
    clearAuth();
    router.push('/seller/login');
  };

  const mainItems: SellerNavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/seller' },
  ];

  const storeItems: SellerNavItem[] = [
    { id: 'orders', label: 'Orders', icon: Package, href: '/seller/orders' },
    { id: 'products', label: 'Products', icon: Boxes, href: '/seller/products' },
    {
      id: 'add-product',
      label: 'Add product',
      icon: PlusCircle,
      href: '/seller/add-product',
      onClick: onAddProductClick,
    },
    { id: 'messages', label: 'Chat', icon: MessageSquare, href: '/seller/messages' },
  ];

  const accountItems: SellerNavItem[] = [
    { id: 'payouts', label: 'Earnings & payouts', icon: Wallet, href: '/seller/earnings' },
    { id: 'settings', label: 'Shop settings', icon: Settings, href: '/seller/settings' },
  ];

  const isItemActive = (item: SellerNavItem) => {
    if (activeTab) {
      if (item.id === 'payouts' && (activeTab === 'earnings' || activeTab === 'earnings-payouts')) {
        return true;
      }
      return activeTab === item.id;
    }
    if (item.id === 'dashboard') return pathname === '/seller' || pathname === '/seller/dashboard';
    return Boolean(item.href && pathname?.startsWith(item.href));
  };

  const renderGroup = (title: string | null, items: SellerNavItem[]) => (
    <div className="space-y-1">
      {title && (
        <span className="block px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {title}
        </span>
      )}
      {items.map((item) => {
        const Icon = item.icon;
        const active = isItemActive(item);

        if (item.onClick) {
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Icon className="h-[18px] w-[18px] text-slate-400 stroke-[1.9]" />
                <span>{item.label}</span>
              </span>
            </button>
          );
        }

        return (
          <Link
            key={item.id}
            href={item.href || '#'}
            onClick={() => {
              onSelectTab?.(item.id);
              onCloseMobile?.();
            }}
            className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] transition ${
              active
                ? 'bg-emerald-50 font-semibold text-[#047857]'
                : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-3">
              <Icon
                className={`h-[18px] w-[18px] stroke-[1.9] ${
                  active ? 'text-[#059669]' : 'text-slate-400'
                }`}
              />
              <span>{item.label}</span>
            </span>
            {item.badge !== undefined && item.badge > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );

  const sidebarContent = (
    <div className="flex h-full w-[252px] flex-col border-r border-slate-200/80 bg-white select-none">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
        <Link href="/seller" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#059669] text-white shadow-xs">
            <Store className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div className="leading-none">
            <span className="text-[15px] font-black tracking-tight text-slate-900">
              Bazaario{' '}
            </span>
            <span className="text-[15px] font-bold tracking-tight text-[#059669]">
              Seller
            </span>
          </div>
        </Link>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        {/* Shop Identity Card */}
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-2.5">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white text-sm font-black text-[#059669]">
            {shop?.photo_url ? (
              <Image
                src={shop.photo_url}
                alt={shop.name}
                fill
                unoptimized
                className="object-cover"
              />
            ) : (
              (shop?.name?.slice(0, 1) || 'S').toUpperCase()
            )}
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[13px] font-bold text-slate-900">
              {shopQuery.isPending ? 'Loading shop…' : shop?.name || 'Your Shop'}
            </p>
            <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500 capitalize">
              {shop?.status ? `${shop.status.replace(/_/g, ' ')} portal` : 'Seller portal'}
            </p>
          </div>
        </div>

        <nav className="space-y-1" aria-label="Seller menu">
          {renderGroup(null, mainItems)}
          {renderGroup('Store', storeItems)}
          {renderGroup('Finance & setup', accountItems)}
        </nav>
      </div>

      {/* Footer */}
      <div className="shrink-0 border-t border-slate-100 px-3 py-3 space-y-1">
        <Link
          href={shop?.id ? `/shop?id=${encodeURIComponent(shop.id)}` : '/shop'}
          target="_blank"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
        >
          <ExternalLink className="h-4 w-4 text-slate-400" />
          <span>View storefront</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-rose-600 transition hover:bg-rose-50 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Log out</span>
        </button>
        <p className="px-3 pt-2 text-[11px] text-slate-400">© {new Date().getFullYear()} Bazaario</p>
      </div>
    </div>
  );

  return (
    <>
      <aside className={`hidden shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen ${className}`}>
        {sidebarContent}
      </aside>

      {isOpenMobile && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
