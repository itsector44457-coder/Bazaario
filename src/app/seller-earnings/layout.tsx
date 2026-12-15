import { ReactNode } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';

export default function SellerEarningsLayout({ children }: { children: ReactNode }) {
  return <RoleGuard role="seller">{children}</RoleGuard>;
}
