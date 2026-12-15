'use client';

import { ReactNode, useEffect, useSyncExternalStore } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { UserRole } from './RoleSelector';
import { useAuthStore } from '@/lib/store/authStore';

const PORTAL_LOGIN_PATH: Record<UserRole, string> = {
  shopper: '/login',
  seller: '/seller/login',
  admin: '/admin/login',
};

function subscribeToHydration(listener: () => void) {
  return useAuthStore.persist.onFinishHydration(listener);
}

function getHydrationSnapshot() {
  return useAuthStore.persist.hasHydrated();
}

interface RoleGuardProps {
  role: UserRole;
  children: ReactNode;
}

export default function RoleGuard({ role, children }: RoleGuardProps) {
  const pathname = usePathname();
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const hasHydrated = useSyncExternalStore(
    subscribeToHydration,
    getHydrationSnapshot,
    () => false
  );
  const publicPortalPaths = role === 'seller' ? ['/seller/login', '/seller/register'] : [PORTAL_LOGIN_PATH[role]];
  const isPublicPortalPath = publicPortalPaths.includes(pathname);

  useEffect(() => {
    if (!hasHydrated || isPublicPortalPath) return;
    if (!isAuthenticated || !user || user.role !== role) {
      router.replace(PORTAL_LOGIN_PATH[role]);
    }
  }, [hasHydrated, isAuthenticated, isPublicPortalPath, role, router, user]);

  if (isPublicPortalPath) return children;
  if (!hasHydrated || !isAuthenticated || user?.role !== role) return null;
  return children;
}
