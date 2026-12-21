'use client';

import dynamic from 'next/dynamic';

const AdminSubscriptionView = dynamic(
  () => import('@/components/admin/AdminSubscriptionView'),
  { ssr: false }
);

export default function AdminSubscriptionClientPage() {
  return <AdminSubscriptionView />;
}
