import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { absoluteUrl } from '@/lib/seo/site';

export const metadata: Metadata = {
  title: 'Local Stores Near You',
  description:
    'Discover nearby grocery, electronics, fashion, medicine and daily-use stores on Bazaario. Browse local shops, products, ratings and delivery options near you.',
  keywords: [
    'local stores near me',
    'nearby shops',
    'hyperlocal marketplace',
    'local grocery store',
    'shop near me',
    'Bazaario local stores',
  ],
  alternates: {
    canonical: absoluteUrl('/local'),
  },
  openGraph: {
    type: 'website',
    url: absoluteUrl('/local'),
    title: 'Local Stores Near You | Bazaario',
    description:
      'Discover nearby shops and everyday essentials on Bazaario — your hyperlocal marketplace.',
    siteName: 'Bazaario',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Local Stores Near You | Bazaario',
    description: 'Discover nearby shops and everyday essentials on Bazaario.',
  },
};

export default function LocalLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
