import { ReactNode } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';

export default function SellerVerificationLayout({ children }: { children: ReactNode }) {
  return <RoleGuard role="seller">{children}</RoleGuard>;
}
