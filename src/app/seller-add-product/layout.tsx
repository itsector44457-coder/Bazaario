import { ReactNode } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';

export default function SellerAddProductLayout({ children }: { children: ReactNode }) {
  return <RoleGuard role="seller">{children}</RoleGuard>;
}
