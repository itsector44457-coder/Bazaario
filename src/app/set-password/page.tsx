import type { Metadata } from 'next';
import { Suspense } from 'react';
import SetPasswordClientPage from './SetPasswordClientPage';

export const metadata: Metadata = {
  title: 'Create Your Password - Bazaario Seller',
  description: 'Set your secure seller account password after shop approval.',
  robots: { index: false, follow: false },
};

export default function SetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-emerald-50/30" />}>
      <SetPasswordClientPage />
    </Suspense>
  );
}
