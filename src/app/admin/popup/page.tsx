'use client';

import React, { useState } from 'react';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminHeaderNav from '@/components/admin/AdminHeaderNav';
import AdminPopupView from '@/components/admin/AdminPopupView';

export default function AdminPopupPage() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F5F7FA] text-slate-900">
      <AdminSidebar
        activeTab="popup"
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeaderNav onOpenMobileMenu={() => setIsMobileMenuOpen(true)} />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8 2xl:max-w-screen-2xl">
          <AdminPopupView />
        </main>
      </div>
    </div>
  );
}
