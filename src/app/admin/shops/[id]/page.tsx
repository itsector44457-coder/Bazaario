'use client';

import React, { Suspense, useState } from 'react';
import { useParams } from 'next/navigation';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminHeaderNav from '@/components/admin/AdminHeaderNav';
import AdminShopDetailView from '@/components/admin/AdminShopDetailView';

export default function AdminShopDetailPage() {
  const params = useParams<{ id: string }>();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F5F7FA] text-slate-900">
      <AdminSidebar
        activeTab="shops"
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeaderNav onOpenMobileMenu={() => setIsMobileMenuOpen(true)} />

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8 2xl:max-w-screen-2xl">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-slate-200/70" />}>
            <AdminShopDetailView shopId={params.id} />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
