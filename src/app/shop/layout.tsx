import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Local Shop',
  description: 'Browse products, offers and ratings from local shops near you on Bazaario.',
  robots: {
    index: false,
    follow: true,
  },
};

export default function ShopLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
