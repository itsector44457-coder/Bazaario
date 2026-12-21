import type { Metadata } from 'next';
import { Suspense } from 'react';
import AdminSubscriptionClientPage from './AdminSubscriptionClientPage';

export const metadata: Metadata = {
  title: 'Subscription Plans - Bazaario Admin',
  description: 'Manage seller subscription plans and pricing on Bazaario',
};

export default function AdminSubscriptionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#059669] border-t-transparent" />
        </div>
      }
    >
      <AdminSubscriptionClientPage />
    </Suspense>
  );
}
