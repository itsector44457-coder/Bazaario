import { ReactNode } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';

export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return <RoleGuard role="shopper">{children}</RoleGuard>;
}
