'use client';

import React, { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useAuthStore } from '@/lib/store/authStore';

export default function QueryProvider({ children }: { children: React.ReactNode }) {
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            retry: (failureCount, error) => {
              if (
                error instanceof Error &&
                'status' in error &&
                typeof (error as { status: number }).status === 'number' &&
                (error as { status: number }).status < 500
              ) {
                return false;
              }
              return failureCount < 1;
            },
          },
        },
      })
  );

  useEffect(() => {
    const onLogout = () => {
      clearAuth();
      queryClient.clear();
    };
    window.addEventListener('bazaario:logout', onLogout);
    return () => window.removeEventListener('bazaario:logout', onLogout);
  }, [clearAuth, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {process.env.NODE_ENV === 'development' && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  );
}
