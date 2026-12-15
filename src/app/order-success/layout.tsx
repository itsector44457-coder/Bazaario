import { ReactNode } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';

export default function OrderSuccessLayout({ children }: { children: ReactNode }) {
  return <RoleGuard role="shopper">{children}</RoleGuard>;
}
