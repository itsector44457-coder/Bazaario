'use client';

import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import Navbar from '@/components/navbar/Navbar';
import UserProfileCard from '@/components/orders/UserProfileCard';
import OrdersSidebarNav, { OrdersNavSection } from '@/components/orders/OrdersSidebarNav';
import OrdersListView from '@/components/orders/OrdersListView';
import WishlistSectionView from '@/components/orders/WishlistSectionView';
import FollowedShopsSectionView from '@/components/orders/FollowedShopsSectionView';
import AddressesSectionView from '@/components/orders/AddressesSectionView';
import PaymentMethodsSectionView from '@/components/orders/PaymentMethodsSectionView';
import AccountSettingsSectionView from '@/components/orders/AccountSettingsSectionView';
import ShopFooter from '@/components/shop-profile/ShopFooter';
import { useConversations } from '@/lib/hooks/useMessages';
import { useWishlist } from '@/lib/hooks/useWishlist';
import { useAuthStore } from '@/lib/store/authStore';

function SectionContent({ section }: { section: OrdersNavSection }) {
  switch (section) {
    case 'orders':
      return <OrdersListView />;
    case 'wishlist':
      return <WishlistSectionView />;
    case 'followed-shops':
      return <FollowedShopsSectionView />;
    case 'addresses':
      return <AddressesSectionView />;
    case 'payment-methods':
      return <PaymentMethodsSectionView />;
    case 'settings':
      return <AccountSettingsSectionView />;
    case 'messages':
      return null; // handled by navigation to /messages
    default:
      return null;
  }
}

export default function MyOrdersPage() {
  const [activeSection, setActiveSection] = useState<OrdersNavSection>('orders');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const wishlist = useWishlist();
  const conversations = useConversations();

  const wishlistCount = wishlist.data?.length ?? 0;
  const unreadMessages = (conversations.data ?? []).reduce(
    (total, conversation) => total + (conversation.unread_count ?? 0),
    0
  );

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#fcfdfd] text-gray-900">
      {/* 1. Navbar */}
      <Navbar />

      {/* 2. Main Layout */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-8 w-full">

        {/* ── Mobile: top account strip + drawer toggle ── */}
        <div className="flex items-center justify-between mb-4 lg:hidden">
          <div>
            <p className="text-xs text-gray-500 font-medium">Signed in as</p>
            <p className="text-sm font-bold text-gray-900">{user?.name ?? 'Bazaario Shopper'}</p>
          </div>
          <button
            onClick={() => setSidebarOpen(true)}
            className="flex items-center gap-1.5 text-xs font-bold text-[#059669] border border-[#059669]/30 px-3 py-1.5 rounded-xl hover:bg-emerald-50 transition"
          >
            <Menu className="w-4 h-4" />
            Account menu
          </button>
        </div>

        {/* ── Mobile Drawer Overlay ── */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
            />
            {/* Drawer */}
            <div className="absolute left-0 top-0 bottom-0 w-72 bg-white shadow-2xl flex flex-col overflow-y-auto">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <span className="text-sm font-bold text-gray-900">My Account</span>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-1.5 rounded-xl hover:bg-gray-100 transition"
                >
                  <X className="w-5 h-5 text-gray-600" />
                </button>
              </div>
              <div className="p-4 space-y-3">
                <UserProfileCard />
                <OrdersSidebarNav
                  activeSection={activeSection}
                  wishlistCount={wishlistCount}
                  unreadMessages={unreadMessages}
                  onSelectSection={(s) => {
                    setActiveSection(s);
                    setSidebarOpen(false);
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* ── Desktop: Two-column grid ── */}
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] 2xl:grid-cols-[280px_1fr] gap-8 items-start">
          {/* Left Sidebar (desktop only) */}
          <aside className="hidden lg:flex flex-col space-y-4 sticky top-6">
            <UserProfileCard />
            <OrdersSidebarNav
              activeSection={activeSection}
              wishlistCount={wishlistCount}
              unreadMessages={unreadMessages}
              onSelectSection={setActiveSection}
            />
          </aside>

          {/* Right Main Content */}
          <section className="min-w-0">
            <SectionContent section={activeSection} />
          </section>
        </div>
      </main>

      {/* 3. Footer */}
      <ShopFooter />
    </div>
  );
}
