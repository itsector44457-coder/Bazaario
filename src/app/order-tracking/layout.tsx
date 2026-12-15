import { ReactNode } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';

export default function OrderTrackingLayout({ children }: { children: ReactNode }) {
  return <RoleGuard role="shopper">{children}</RoleGuard>;
}
