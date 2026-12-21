'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store/authStore';
import { useEffect } from 'react';

const SetPasswordForm = dynamic(
  () => import('@/components/auth/SetPasswordForm'),
  { ssr: false }
);

export default function SetPasswordClientPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  // If user somehow lands here without being logged in, redirect to seller login
  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/login?role=seller');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) return null;

  return <SetPasswordForm />;
}
