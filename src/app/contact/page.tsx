import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, Globe, Mail, MapPin, ShieldCheck, Store } from 'lucide-react';
import LegalPageLayout, { PolicySection } from '@/components/legal/LegalPageLayout';

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Official customer support, seller onboarding, and grievance contact details for Bazaario (bazaario.online).',
  alternates: { canonical: 'https://bazaario.online/contact' },
  openGraph: {
    title: 'Contact Us | Bazaario',
    description: 'Reach Bazaario support at connect@bazaario.online.',
    url: 'https://bazaario.online/contact',
  },
};

export default function ContactUsPage() {
  return (
    <LegalPageLayout
      activeKey="contact"
      badge="Customer Support"
      title="Contact Us"
      subtitle="Need help with an order, refund, payment, or seller account? Reach our official Bazaario support team below."
    >
      {/* Key Contact Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
          <div className="flex items-center gap-2 text-emerald-800">
            <Mail className="h-5 w-5" />
            <h2 className="text-sm font-black">Official Support Email</h2>
          </div>
          <a
            href="mailto:connect@bazaario.online"
            className="mt-2 block break-all text-base font-extrabold text-emerald-700 hover:underline"
          >
            connect@bazaario.online
          </a>
          <p className="mt-1 text-xs text-emerald-900/75">
            For order help, refunds, payment queries, seller verification &amp; general support.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <div className="flex items-center gap-2 text-slate-800">
            <Globe className="h-5 w-5 text-emerald-600" />
            <h2 className="text-sm font-black">Website &amp; Platform</h2>
          </div>
          <a
            href="https://bazaario.online"
            className="mt-2 block text-base font-extrabold text-slate-900 hover:text-emerald-700 hover:underline"
          >
            https://bazaario.online
          </a>
          <p className="mt-1 text-xs text-slate-500">
            Operating Entity: <strong>Bazaario</strong> (Hyperlocal Marketplace)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <div className="flex items-center gap-2 text-slate-800">
            <MapPin className="h-5 w-5 text-emerald-600" />
            <h2 className="text-sm font-black">Operating Location</h2>
          </div>
          <p className="mt-2 text-sm font-bold text-slate-900">Mumbai, Maharashtra, India</p>
          <p className="mt-1 text-xs text-slate-500">
            Serving verified local shops and shoppers across India.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <div className="flex items-center gap-2 text-slate-800">
            <Clock className="h-5 w-5 text-emerald-600" />
            <h2 className="text-sm font-black">Support Hours &amp; Response Time</h2>
          </div>
          <p className="mt-2 text-sm font-bold text-slate-900">Mon – Sat, 9:00 AM – 7:00 PM IST</p>
          <p className="mt-1 text-xs text-slate-500">
            Typical email response time: within <strong>24–48 business hours</strong>.
          </p>
        </div>
      </div>

      <PolicySection number="1" title="Order, Payment & Refund Assistance">
        <p>
          When writing to us about an order, refund, or failed Razorpay transaction, please include your{' '}
          <strong>registered email/phone</strong>, <strong>Order ID</strong>, and (for payment queries)
          your <strong>payment reference ID</strong> so our team can assist you quickly.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Link
            href="/orders"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Go to My Orders
          </Link>
          <Link
            href="/order-tracking"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Track an Order
          </Link>
          <Link
            href="/refund-policy"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Cancellation &amp; Refund Policy
          </Link>
        </div>
      </PolicySection>

      <PolicySection number="2" title="Seller Onboarding & Merchant Support">
        <p className="flex items-start gap-2">
          <Store className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            Want to list your local shop on Bazaario or check your KYC verification status? Visit{' '}
            <Link href="/seller/register" className="font-semibold text-emerald-700 hover:underline">
              Seller Registration
            </Link>{' '}
            or email{' '}
            <a href="mailto:connect@bazaario.online" className="font-semibold text-emerald-700 hover:underline">
              connect@bazaario.online
            </a>{' '}
            with your shop name.
          </span>
        </p>
      </PolicySection>

      <PolicySection number="3" title="Grievance Redressal (Consumer Protection E-Commerce Rules)">
        <p className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            In accordance with applicable Indian Information Technology and Consumer Protection
            (E-Commerce) Rules, any grievance regarding orders, seller conduct, privacy, or platform
            policies may be submitted with the subject line <strong>&ldquo;Grievance&rdquo;</strong> to{' '}
            <a href="mailto:connect@bazaario.online" className="font-semibold text-emerald-700 hover:underline">
              connect@bazaario.online
            </a>
            . We acknowledge grievances within <strong>48 hours</strong> and aim to resolve them within{' '}
            <strong>30 days</strong> of receipt.
          </span>
        </p>
      </PolicySection>
    </LegalPageLayout>
  );
}
