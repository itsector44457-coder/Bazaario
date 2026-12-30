'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, Store, Settings as SettingsIcon, LogOut, ChevronDown } from 'lucide-react';
import NotificationBell from '@/components/shared/NotificationBell';
import { logout } from '@/lib/api/auth';

interface SellerHeaderNavProps {
  shopName?: string;
  shopId?: string | null;
  shopAvatar?: string | null;
  onMobileMenuClick?: () => void;
}

const TITLES: Array<[string, string]> = [
  ['/seller/add-product', 'Add Product'],
  ['/seller/orders', 'Orders'],
  ['/seller/products', 'Products'],
  ['/seller/messages', 'Messages'],
  ['/seller/earnings', 'Earnings'],
  ['/seller/verification', 'Verification'],
  ['/seller/settings', 'Settings'],
  ['/seller', 'Dashboard'],
];

export default function SellerHeaderNav({
  shopName,
  shopId,
  shopAvatar,
  onMobileMenuClick,
}: SellerHeaderNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const title =
    TITLES.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`))?.[1] ??
    'Dashboard';

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    router.push('/seller/login');
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/90 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onMobileMenuClick}
          aria-label="Open menu"
          className="rounded-lg p-2 text-gray-600 transition hover:bg-gray-100 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-extrabold tracking-tight text-gray-900 sm:text-lg">
            {title}
          </h1>
          {shopName && (
            <p className="truncate text-xs font-medium text-gray-400">{shopName}</p>
          )}
        </div>

        {shopId && (
          <Link
            href={`/shop/${shopId}`}
            className="hidden items-center gap-1.5 rounded-full border border-gray-200 px-3.5 py-1.5 text-[13px] font-semibold text-gray-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 md:inline-flex"
          >
            <Store className="h-4 w-4" />
            View store
          </Link>
        )}

        <NotificationBell />

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-full p-1 transition hover:bg-gray-100"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            {shopAvatar ? (
              <Image
                src={shopAvatar}
                alt={shopName ?? 'Shop'}
                width={36}
                height={36}
                className="h-9 w-9 rounded-full object-cover ring-1 ring-gray-200"
              />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700 ring-1 ring-emerald-200">
                {shopName?.charAt(0)?.toUpperCase() ?? 'S'}
              </span>
            )}
            <ChevronDown
              className={`hidden h-4 w-4 text-gray-400 transition-transform sm:block ${menuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {menuOpen && (
            <>
              <button
                type="button"
                aria-label="Close menu"
                className="fixed inset-0 z-10 cursor-default"
                onClick={() => setMenuOpen(false)}
              />
              <div
                role="menu"
                className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-2xl border border-gray-200 bg-white py-1.5 shadow-lg"
              >
                {shopName && (
                  <div className="border-b border-gray-100 px-4 py-2.5">
                    <p className="truncate text-sm font-bold text-gray-900">{shopName}</p>
                    <p className="text-xs font-medium text-gray-400">Seller account</p>
                  </div>
                )}
                {shopId && (
                  <Link
                    href={`/shop/${shopId}`}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                  >
                    <Store className="h-4 w-4 text-gray-400" />
                    View storefront
                  </Link>
                )}
                <Link
                  href="/seller/settings"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  <SettingsIcon className="h-4 w-4 text-gray-400" />
                  Store settings
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Log out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
