import { ReactNode } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';
import { NOINDEX_METADATA } from '@/lib/seo/site';

export const metadata = NOINDEX_METADATA;

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <RoleGuard role="admin">{children}</RoleGuard>;
}
