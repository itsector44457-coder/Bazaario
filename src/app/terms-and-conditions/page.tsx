import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPageLayout, { PolicySection } from '@/components/legal/LegalPageLayout';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description:
    'Terms and Conditions governing shoppers, sellers, orders, payments, and marketplace usage on Bazaario (bazaario.online).',
  alternates: { canonical: 'https://bazaario.online/terms-and-conditions' },
  openGraph: {
    title: 'Terms & Conditions | Bazaario',
    description: 'Terms and Conditions for using Bazaario (bazaario.online).',
    url: 'https://bazaario.online/terms-and-conditions',
  },
};

export default function TermsAndConditionsPage() {
  return (
    <LegalPageLayout
      activeKey="terms"
      badge="Legal & Compliance"
      title="Terms & Conditions"
      subtitle="Please read these Terms & Conditions carefully before accessing, browsing, registering, or placing orders on Bazaario."
    >
      <PolicySection number="1" title="Acceptance of Terms">
        <p>
          By accessing or using <strong>https://bazaario.online</strong> (the &ldquo;Platform&rdquo;), you
          agree to be bound by these Terms &amp; Conditions, our{' '}
          <Link href="/privacy-policy" className="font-semibold text-emerald-700 hover:underline">
            Privacy Policy
          </Link>
          ,{' '}
          <Link href="/refund-policy" className="font-semibold text-emerald-700 hover:underline">
            Cancellation &amp; Refund Policy
          </Link>
          , and{' '}
          <Link href="/shipping-policy" className="font-semibold text-emerald-700 hover:underline">
            Shipping &amp; Delivery Policy
          </Link>
          . If you do not agree with any part of these terms, please discontinue use of the Platform.
        </p>
      </PolicySection>

      <PolicySection number="2" title="Marketplace Role">
        <p>
          Bazaario is an online hyperlocal marketplace that connects buyers (&ldquo;Shoppers&rdquo;) with
          independent verified local merchants (&ldquo;Sellers&rdquo;). Products listed on the Platform are
          sold directly by the respective Sellers, who are responsible for product quality, legality,
          accuracy of listings, tax invoices, inventory availability, and order fulfillment.
        </p>
      </PolicySection>

      <PolicySection number="3" title="User Accounts & Verification">
        <ul>
          <li>You must be at least 18 years old and capable of entering a binding contract under Indian law.</li>
          <li>Accounts require accurate registration details and email/mobile OTP verification.</li>
          <li>You are responsible for maintaining the confidentiality of your login credentials and all activity conducted through your account.</li>
          <li>We reserve the right to suspend or terminate accounts involved in fraud, abuse, fake orders, or violation of these terms.</li>
        </ul>
      </PolicySection>

      <PolicySection number="4" title="Orders, Pricing & Payments">
        <ul>
          <li>All prices are listed in <strong>Indian Rupees (INR / ₹)</strong> and include or display applicable charges clearly before checkout.</li>
          <li>Submitting an order constitutes an offer to purchase. An order is confirmed once accepted by the Seller (and payment succeeds, for prepaid orders).</li>
          <li>Online payments (UPI, cards, net banking, wallets) are securely processed via <strong>Razorpay</strong>. Cash on Delivery (COD) may be available for eligible local orders.</li>
          <li>In the event of a pricing error, technical issue, or out-of-stock item, we or the Seller may cancel the order and refund any prepaid amount as detailed in our Refund Policy.</li>
        </ul>
      </PolicySection>

      <PolicySection number="5" title="Seller Onboarding, KYC & Listing Policies">
        <ul>
          <li>Sellers must submit truthful business, bank, tax (PAN/GSTIN where applicable), and identity (Aadhaar) documents for verification before listing products publicly.</li>
          <li>Sellers may not list counterfeit, illegal, stolen, hazardous, expired, or prohibited goods under Indian law.</li>
          <li>Bazaario reserves the right to approve, reject, flag, remove listings, or suspend shops that violate platform standards or receive verified customer complaints.</li>
          <li>Applicable platform commission rates are displayed in the Seller Portal and deducted prior to net payout settlement to the Seller&apos;s verified bank account.</li>
        </ul>
      </PolicySection>

      <PolicySection number="6" title="Rentals & Security Deposits">
        <p>
          Where rental listings are offered, Shoppers agree to return rented items on time and in the same
          working condition (excluding normal wear and tear). Any refundable security deposit collected is
          returned in accordance with our{' '}
          <Link href="/refund-policy" className="font-semibold text-emerald-700 hover:underline">
            Cancellation &amp; Refund Policy
          </Link>
          , less applicable deductions for verified damage or late return.
        </p>
      </PolicySection>

      <PolicySection number="7" title="Prohibited Conduct">
        <p>You agree not to:</p>
        <ul>
          <li>Misuse OTPs, payment gateways, coupons, or promotional offers.</li>
          <li>Attempt to scrape, reverse engineer, disrupt, or gain unauthorized access to the Platform or other users&apos; accounts.</li>
          <li>Post false, abusive, defamatory, or unlawful content or reviews.</li>
        </ul>
      </PolicySection>

      <PolicySection number="8" title="Intellectual Property & Limitation of Liability">
        <p>
          All Bazaario trademarks, logos, software, layouts, and content remain the property of Bazaario
          (except Seller-supplied product content, for which Sellers grant us a license to display on the
          Platform). To the fullest extent permitted by law, Bazaario&apos;s aggregate liability for any
          claim arising from a transaction shall not exceed the amount paid by you for the specific order
          in dispute.
        </p>
      </PolicySection>

      <PolicySection number="9" title="Governing Law & Contact">
        <p>
          These Terms &amp; Conditions are governed by the laws of India. Any disputes shall be subject to
          the exclusive jurisdiction of the competent courts in <strong>Mumbai, Maharashtra, India</strong>.
          For questions regarding these terms, contact{' '}
          <a href="mailto:connect@bazaario.online" className="font-semibold text-emerald-700 hover:underline">
            connect@bazaario.online
          </a>
          .
        </p>
      </PolicySection>
    </LegalPageLayout>
  );
}
