'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  ClipboardList,
  Package,
  PlusCircle,
  MessageSquare,
  Wallet,
  ShieldCheck,
  Settings as SettingsIcon,
  Store,
  LogOut,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { Shop } from '@/lib/api/types';
import { logout } from '@/lib/api/auth';

interface SellerSidebarProps {
  shop?: Shop | null;
  pendingOrders?: number;
  unreadChats?: number;
  onNavigate?: () => void;
  onClose?: () => void;
}

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

function formatBadge(count: number): string {
  return count > 99 ? '99+' : String(count);
}

function statusChip(status?: string) {
  switch (status) {
    case 'approved':
      return { text: 'Approved', classes: 'bg-emerald-50 text-emerald-700 ring-emerald-200' };
    case 'rejected':
    case 'suspended':
      return { text: 'Needs attention', classes: 'bg-red-50 text-red-600 ring-red-200' };
    default:
      return { text: 'Under review', classes: 'bg-amber-50 text-amber-700 ring-amber-200' };
  }
}

export default function SellerSidebar({
  shop,
  pendingOrders = 0,
  unreadChats = 0,
  onNavigate,
  onClose,
}: SellerSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems: NavItem[] = [
    { href: '/seller', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/seller/orders', label: 'Orders', icon: ClipboardList, badge: pendingOrders },
    { href: '/seller/products', label: 'Products', icon: Package },
    { href: '/seller/add-product', label: 'Add Product', icon: PlusCircle },
    { href: '/seller/messages', label: 'Messages', icon: MessageSquare, badge: unreadChats },
    { href: '/seller/earnings', label: 'Earnings', icon: Wallet },
    { href: '/seller/verification', label: 'Verification', icon: ShieldCheck },
    { href: '/seller/settings', label: 'Settings', icon: SettingsIcon },
  ];

  const isActive = (href: string) =>
    pathname === href || (href !== '/seller' && pathname.startsWith(`${href}/`));

  const handleLogout = async () => {
    await logout();
    router.push('/seller/login');
    router.refresh();
  };

  const chip = statusChip(shop?.status);

  return (
    <div className="flex h-full w-full flex-col border-r border-gray-200 bg-white">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 pb-5 pt-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
          <Store className="h-5 w-5" strokeWidth={2.2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-extrabold leading-tight tracking-tight text-gray-900">
            Bazaario
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Seller Center
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Seller">
        {navItems.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                active
                  ? 'bg-emerald-50 text-emerald-700 shadow-[inset_0_0_0_1px_rgba(16,185,129,0.25)]'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-emerald-600' : 'text-gray-400 group-hover:text-gray-600'}`}
                strokeWidth={2.1}
              />
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge != null && item.badge > 0 && (
                <span className="min-w-[22px] rounded-full bg-emerald-600 px-1.5 py-0.5 text-center text-[11px] font-bold leading-none text-white">
                  {formatBadge(item.badge)}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Shop card + logout */}
      <div className="space-y-3 border-t border-gray-100 px-4 py-4">
        {shop && (
          <div className="flex items-center gap-3">
            {shop.photo_url ? (
              <Image
                src={shop.photo_url}
                alt={shop.name}
                width={40}
                height={40}
                className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-gray-200"
              />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700 ring-1 ring-emerald-200">
                {shop.name?.charAt(0)?.toUpperCase() ?? 'S'}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-gray-900">{shop.name}</p>
              <span
                className={`mt-0.5 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset ${chip.classes}`}
              >
                {chip.text}
              </span>
            </div>
          </div>
        )}
        {shop?.id && (
          <Link
            href={`/shop/${shop.id}`}
            onClick={onNavigate}
            className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-[13px] font-semibold text-gray-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
          >
            <Store className="h-4 w-4" />
            View your storefront
          </Link>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-[13px] font-semibold text-gray-500 transition hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </div>
    </div>
  );
}
