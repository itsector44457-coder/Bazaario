import type { MetadataRoute } from 'next';
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from '@/lib/seo/site';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#ffffff',
    theme_color: '#059669',
    lang: 'en-IN',
    categories: ['shopping', 'food', 'lifestyle'],
    icons: [
      {
        src: '/favicon.ico',
        sizes: 'any',
        type: 'image/x-icon',
      },
      {
        src: '/icon.png',
        sizes: 'any',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
      {
        src: '/Images/logo-cropped.png',
        sizes: 'any',
        type: 'image/png',
        purpose: 'any',
      },
    ],
    shortcuts: [
      {
        name: 'Deals of the Day',
        short_name: 'Deals',
        description: 'Today’s best deals from local stores near you.',
        url: '/deals',
      },
      {
        name: 'Local Stores',
        short_name: 'Local',
        description: 'Discover nearby local stores on Bazaario.',
        url: '/local',
      },
      {
        name: 'Rent Products',
        short_name: 'Rentals',
        description: 'Rent products from local stores near you.',
        url: '/rental',
      },
    ],
    screenshots: [
      {
        src: '/Images/HomeBanner/E-CommerceShoppingScene.png',
        sizes: 'any',
        type: 'image/png',
        form_factor: 'wide',
        label: SITE_TAGLINE,
      },
    ],
  };
}
