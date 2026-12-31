'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  CreditCard,
  ExternalLink,
  Flame,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  Package,
  Percent,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/lib/store/authStore';
import { useAdminDashboard } from '@/lib/hooks/useAdmin';
import { logout } from '@/lib/api/auth';

interface AdminSidebarProps {
  activeTab?: string;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
  className?: string;
}

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: number;
}

export default function AdminSidebar({
  activeTab = 'dashboard',
  isOpenMobile = false,
  onCloseMobile,
  className = '',
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const { data: dashboard } = useAdminDashboard();

  const overviewItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  ];

  const marketplaceItems: NavItem[] = [
    {
      id: 'approvals',
      label: 'Shop approvals',
      href: '/admin/approvals',
      icon: Store,
      badge: dashboard?.pending_shops,
    },
    { id: 'shops', label: 'Shops', href: '/admin/shops', icon: Building2 },
    {
      id: 'moderation',
      label: 'Moderation',
      href: '/admin/moderation',
      icon: ShieldAlert,
      badge: dashboard?.flagged_products,
    },
    { id: 'orders', label: 'Orders', href: '/admin/orders', icon: Package },
    { id: 'users', label: 'Users', href: '/admin/users', icon: Users },
  ];

  const financeItems: NavItem[] = [
    { id: 'finance', label: 'Commission & payouts', href: '/admin/commission', icon: Percent },
    { id: 'payments', label: 'Payments', href: '/admin/payments', icon: Wallet },
    { id: 'categories', label: 'Categories', href: '/admin/categories', icon: FolderTree },
    { id: 'subscription', label: 'Subscription plans', href: '/admin/subscription', icon: CreditCard },
  ];

  const communicationItems: NavItem[] = [
    { id: 'emails', label: 'Email Center', href: '/admin/emails', icon: Mail },
  ];

  const storefrontItems: NavItem[] = [
    { id: 'popup', label: 'Startup popup', href: '/admin/popup', icon: Megaphone },
    { id: 'deals', label: 'Deals of the Day', href: '/admin/deals', icon: Flame },
    { id: 'showcase', label: 'Made local page', href: '/admin/showcase', icon: Sparkles },
  ];

  const renderNavGroup = (title: string | null, items: NavItem[]) => (
    <div className="space-y-1">
      {title && (
        <span className="block px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {title}
        </span>
      )}
      {items.map((item) => {
        const Icon = item.icon;
        const isActive =
          activeTab === item.id ||
          (item.id === 'dashboard' && (pathname === '/admin' || pathname === '/admin/dashboard')) ||
          (item.id === 'approvals' && (pathname === '/admin/approvals' || pathname === '/admin/shop-approvals')) ||
          (item.id === 'shops' && pathname === '/admin/shops') ||
          (item.id === 'moderation' && pathname === '/admin/moderation') ||
          (item.id === 'orders' && pathname === '/admin/orders') ||
          (item.id === 'users' && pathname === '/admin/users') ||
          (item.id === 'finance' && pathname === '/admin/commission') ||
          (item.id === 'categories' && pathname === '/admin/categories') ||
          (item.id === 'subscription' && pathname === '/admin/subscription') ||
          (item.id === 'popup' && pathname === '/admin/popup') ||
          (item.id === 'deals' && pathname === '/admin/deals') ||
          (item.id === 'showcase' && pathname === '/admin/showcase') ||
          (item.id === 'emails' && pathname === '/admin/emails');

        return (
          <Link
            key={item.id}
            href={item.href}
            onClick={onCloseMobile}
            className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] transition ${
              isActive
                ? 'bg-emerald-50 font-semibold text-[#047857]'
                : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-3">
              <Icon
                className={`h-[18px] w-[18px] stroke-[1.9] ${
                  isActive ? 'text-[#059669]' : 'text-slate-400'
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
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
        <Link href="/admin" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#059669] text-white shadow-xs">
            <ShieldCheck className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div className="leading-none">
            <span className="text-[15px] font-black tracking-tight text-slate-900">
              Bazaario{' '}
            </span>
            <span className="text-[15px] font-bold tracking-tight text-[#059669]">
              Admin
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

      {/* Scrollable Nav */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        {/* Platform Portal Card */}
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[#047857]">
            <Store className="h-5 w-5 stroke-[2]" />
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[13px] font-bold text-slate-900">Bazaario</p>
            <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
              Admin portal
            </p>
          </div>
        </div>

        <nav className="space-y-1" aria-label="Admin Navigation">
          {renderNavGroup(null, overviewItems)}
          {renderNavGroup('Marketplace', marketplaceItems)}
          {renderNavGroup('Communication', communicationItems)}
          {renderNavGroup('Storefront', storefrontItems)}
          {renderNavGroup('Finance & setup', financeItems)}
        </nav>
      </div>

      {/* Footer */}
      <div className="shrink-0 border-t border-slate-100 px-3 py-3 space-y-1">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
        >
          <ExternalLink className="h-4 w-4 text-slate-400" />
          <span>View marketplace</span>
        </Link>

        <button
          type="button"
          onClick={async () => {
            await logout();
            clearAuth();
            router.push('/admin/login');
          }}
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
