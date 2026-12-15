import { ReactNode } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';

export default function SellerSettingsLayout({ children }: { children: ReactNode }) {
  return <RoleGuard role="seller">{children}</RoleGuard>;
}
