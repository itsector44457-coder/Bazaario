import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import JsonLd from '@/components/seo/JsonLd';
import { FAQ_ITEMS } from '@/lib/seo/faq-data';
import { SITE_NAME, absoluteUrl } from '@/lib/seo/site';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions',
  description:
    'Answers about shopping on Bazaario: how ordering works, delivery charges (free above ₹499), online payments via Razorpay, order tracking, rentals, selling your shop, and support contact details.',
  alternates: {
    canonical: absoluteUrl('/faq'),
  },
  openGraph: {
    type: 'website',
    title: `FAQ | ${SITE_NAME}`,
    description:
      'How Bazaario works: ordering from local shops, delivery charges, secure online payments, order tracking, rentals and seller registration.',
    url: absoluteUrl('/faq'),
    siteName: SITE_NAME,
  },
};

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ_ITEMS.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer,
    },
  })),
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: absoluteUrl('/'),
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'FAQ',
      item: absoluteUrl('/faq'),
    },
  ],
};

const usefulLinks = [
  { label: 'Shipping & Delivery Policy', href: '/shipping-policy' },
  { label: 'Refund & Cancellation Policy', href: '/refund-policy' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms & Conditions', href: '/terms-and-conditions' },
  { label: 'Contact Support', href: '/contact' },
  { label: 'Register Your Shop', href: '/seller-registration' },
];

export default function FaqPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <JsonLd data={faqSchema} />
      <JsonLd data={breadcrumbSchema} />

      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-xs font-black tracking-widest text-emerald-600 uppercase">
          Help Centre
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-gray-950 sm:text-4xl">
          Frequently Asked Questions
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-gray-600 sm:text-base">
          Everything you need to know about shopping on {SITE_NAME} from local
          stores near you — ordering, delivery charges, payments, tracking,
          rentals and selling your own shop.
        </p>

        <div className="mt-10 divide-y divide-gray-100">
          {FAQ_ITEMS.map((item) => (
            <section key={item.question} className="py-6 first:pt-0">
              <h2 className="text-lg font-extrabold tracking-tight text-gray-950">
                {item.question}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-600 sm:text-[15px]">
                {item.answer}
              </p>
            </section>
          ))}
        </div>

        <section className="mt-4 rounded-3xl border border-emerald-100 bg-emerald-50/60 p-6">
          <h2 className="text-base font-extrabold tracking-tight text-gray-950">
            Useful links
          </h2>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {usefulLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm font-semibold text-emerald-800 underline-offset-2 transition hover:text-emerald-600 hover:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-gray-600">
            Still need help? Email us at{' '}
            <a
              href="mailto:connect@bazaario.online"
              className="font-bold text-emerald-800 underline-offset-2 hover:underline"
            >
              connect@bazaario.online
            </a>
            .
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
}
