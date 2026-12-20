import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Subscription Plans - Bazaario Admin',
  description: 'Manage seller subscription plans and pricing on Bazaario',
};

const AdminSubscriptionView = dynamic(
  () => import('@/components/admin/AdminSubscriptionView'),
  { ssr: false }
);

export default function AdminSubscriptionPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-[#059669] border-t-transparent" /></div>}>
      <AdminSubscriptionView />
    </Suspense>
  );
}
