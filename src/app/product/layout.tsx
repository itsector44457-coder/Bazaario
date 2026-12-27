import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Products',
  description: 'Browse products from local stores near you on Bazaario.',
  robots: {
    index: false,
    follow: true,
  },
};

export default function ProductLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
