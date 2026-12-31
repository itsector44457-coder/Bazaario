'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import SellerSidebar from './SellerSidebar';
import SellerHeaderNav from './SellerHeaderNav';
import { useSellerDashboard, useSellerSettings } from '@/lib/hooks/useSeller';
import { useConversations } from '@/lib/hooks/useMessages';
import SellerDocumentRequestPopup from '@/components/seller-verification/SellerDocumentRequestPopup';
import { ApiError } from '@/lib/api/client';

/**
 * Shared seller panel shell: sidebar + header + content area.
 * Every /seller/* page renders inside this shell (except login/register),
 * so navigation state, shop info and live badges stay consistent.
 */
export default function SellerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();
  const { data: shop, error: shopError } = useSellerSettings();
  const { data: dashboard } = useSellerDashboard();
  const { data: conversations } = useConversations();

  // A seller account without a shop yet (e.g. just converted from Shopper
  // by an admin) must complete the shop registration form first.
  const noShop = shopError instanceof ApiError && shopError.status === 404;
  useEffect(() => {
    if (noShop) router.replace('/seller-registration');
  }, [noShop, router]);

  if (pathname === '/seller/login' || pathname === '/seller/register') {
    return <>{children}</>;
  }

  if (noShop) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7f9] px-4 text-center text-sm font-semibold text-gray-500">
        Redirecting to shop registration…
      </div>
    );
  }

  const unreadChats = (conversations ?? []).reduce(
    (sum, c) => sum + (c.unread_count ?? 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-gray-900 antialiased">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[268px] lg:block">
        <SellerSidebar
          shop={shop ?? null}
          pendingOrders={dashboard?.pending_orders ?? 0}
          unreadChats={unreadChats}
        />
      </aside>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${mobileOpen ? '' : 'pointer-events-none'}`}
        aria-hidden={!mobileOpen}
      >
        <div
          onClick={() => setMobileOpen(false)}
          className={`absolute inset-0 bg-gray-950/50 transition-opacity duration-300 ${
            mobileOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div
          className={`absolute inset-y-0 left-0 w-[280px] shadow-2xl transition-transform duration-300 ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <SellerSidebar
            shop={shop ?? null}
            pendingOrders={dashboard?.pending_orders ?? 0}
            unreadChats={unreadChats}
            onNavigate={() => setMobileOpen(false)}
            onClose={() => setMobileOpen(false)}
          />
        </div>
      </div>

      {/* Main column */}
      <div className="flex min-h-screen flex-col lg:pl-[268px]">
        <SellerHeaderNav
          shopName={shop?.name}
          shopId={shop?.id}
          shopAvatar={shop?.photo_url ?? null}
          onMobileMenuClick={() => setMobileOpen(true)}
        />
        <main className="flex flex-1 flex-col px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col">{children}</div>
        </main>
      </div>
      <SellerDocumentRequestPopup />
    </div>
  );
}
