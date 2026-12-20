import React, { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, Mail, ShieldCheck } from 'lucide-react';
import Logo from '@/components/navbar/Logo';
import Footer from '@/components/footer/Footer';

export interface LegalNavKey {
  href: string;
  label: string;
  key: 'privacy' | 'terms' | 'refund' | 'shipping' | 'contact';
}

export const LEGAL_LINKS: LegalNavKey[] = [
  { key: 'privacy', href: '/privacy-policy', label: 'Privacy Policy' },
  { key: 'terms', href: '/terms-and-conditions', label: 'Terms & Conditions' },
  { key: 'refund', href: '/refund-policy', label: 'Cancellation & Refund Policy' },
  { key: 'shipping', href: '/shipping-policy', label: 'Shipping & Delivery Policy' },
  { key: 'contact', href: '/contact', label: 'Contact Us' },
];

export const POLICY_LAST_UPDATED = 'December 20, 2026';

export function PolicySection({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 border-b border-slate-100 pb-6 last:border-b-0 last:pb-0">
      <h2 className="flex items-baseline gap-2.5 text-lg font-extrabold text-slate-900">
        <span className="text-sm font-black text-emerald-600">{number}.</span>
        <span>{title}</span>
      </h2>
      <div className="space-y-3 text-sm leading-relaxed text-slate-600 [&_strong]:font-semibold [&_strong]:text-slate-900 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

export default function LegalPageLayout({
  activeKey,
  badge,
  title,
  subtitle,
  children,
}: {
  activeKey: LegalNavKey['key'];
  badge: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-slate-900">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Logo size="sm" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Marketplace
          </Link>
        </div>
      </header>

      {/* Hero Band */}
      <div className="bg-[#042d1f] text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            {badge}
          </span>
          <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-emerald-100/80">{subtitle}</p>
          <p className="mt-4 text-xs font-medium text-emerald-200/70">
            Last updated: {POLICY_LAST_UPDATED} · Applies to{' '}
            <a href="https://bazaario.online" className="underline underline-offset-2 hover:text-white">
              bazaario.online
            </a>
          </p>
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3">
            <nav
              aria-label="Legal & policy pages"
              className="flex gap-2 overflow-x-auto pb-2 lg:sticky lg:top-24 lg:flex-col lg:gap-1 lg:overflow-visible lg:rounded-2xl lg:border lg:border-slate-200/80 lg:bg-white lg:p-3"
            >
              {LEGAL_LINKS.map((item) => {
                const isActive = item.key === activeKey;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`shrink-0 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 lg:border-transparent'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:border-transparent lg:bg-transparent'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="mt-3 hidden rounded-xl bg-slate-50 p-3 text-[11px] text-slate-500 lg:block">
                <p className="font-bold text-slate-700">Need help?</p>
                <a
                  href="mailto:connect@bazaario.online"
                  className="mt-1 inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:underline break-all"
                >
                  <Mail className="h-3 w-3 shrink-0" />
                  connect@bazaario.online
                </a>
              </div>
            </nav>
          </aside>

          {/* Policy Document Card */}
          <article className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8 lg:col-span-9">
            <div className="space-y-6">{children}</div>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  );
}
