'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminHeaderNav from '@/components/admin/AdminHeaderNav';
import AdminEmailView from '@/components/admin/AdminEmailView';

function EmailCenterContent() {
  const searchParams = useSearchParams();
  const shopId = searchParams.get('shopId') ?? undefined;
  return <AdminEmailView initialShopId={shopId} />;
}

export default function AdminEmailsPage() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F5F7FA] text-slate-900">
      <AdminSidebar
        activeTab="emails"
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeaderNav onOpenMobileMenu={() => setIsMobileMenuOpen(true)} />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8 2xl:max-w-screen-2xl">
          <Suspense fallback={<p className="p-8 text-center text-sm text-slate-500">Email Center load ho raha hai…</p>}>
            <EmailCenterContent />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
