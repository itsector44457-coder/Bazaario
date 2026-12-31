import { Suspense } from 'react';
import type { Metadata } from 'next';
import SellerRegistrationView from '@/components/seller-registration/SellerRegistrationView';

export const metadata: Metadata = {
  title: 'Register Your Shop — Bazaario Seller',
  description:
    'Register your local shop on Bazaario and start selling to nearby customers. Complete your shop details, KYC documents and bank details.',
  robots: { index: false, follow: false },
};

export default function SellerRegistrationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-emerald-50/30" />
      }
    >
      <SellerRegistrationView />
    </Suspense>
  );
}
