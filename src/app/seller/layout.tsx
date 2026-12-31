import { ReactNode } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';
import SellerShell from '@/components/seller-products/SellerShell';
import { NOINDEX_METADATA } from '@/lib/seo/site';

export const metadata = NOINDEX_METADATA;

export default function SellerLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard role="seller">
      <SellerShell>{children}</SellerShell>
    </RoleGuard>
  );
}
