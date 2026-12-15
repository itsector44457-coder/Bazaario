'use client';

import { ReactNode } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <RoleGuard role="admin">{children}</RoleGuard>;
}
