import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPageLayout, { PolicySection } from '@/components/legal/LegalPageLayout';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'How Bazaario (bazaario.online) collects, uses, stores, and protects personal data for shoppers and sellers, including payment and KYC information.',
  alternates: { canonical: 'https://bazaario.online/privacy-policy' },
  openGraph: {
    title: 'Privacy Policy | Bazaario',
    description: 'Privacy practices and data protection policy for Bazaario (bazaario.online).',
    url: 'https://bazaario.online/privacy-policy',
  },
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      activeKey="privacy"
      badge="Legal & Compliance"
      title="Privacy Policy"
      subtitle="This Privacy Policy explains how Bazaario collects, uses, discloses, and safeguards your information when you visit bazaario.online or use our marketplace services."
    >
      <PolicySection number="1" title="Overview & Scope">
        <p>
          <strong>Bazaario</strong> (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;) operates the
          hyperlocal marketplace platform available at <strong>https://bazaario.online</strong> (and{' '}
          <strong>https://www.bazaario.online</strong>). By accessing or using our platform as a shopper,
          seller, or visitor, you agree to the collection and use of information in accordance with this
          Privacy Policy and applicable Indian laws, including the Information Technology Act, 2000 and the
          Digital Personal Data Protection Act, 2023.
        </p>
      </PolicySection>

      <PolicySection number="2" title="Information We Collect">
        <p>Depending on how you use Bazaario, we may collect the following categories of data:</p>
        <ul>
          <li>
            <strong>Account &amp; Identity Data:</strong> Full name, email address, mobile number, password
            (stored securely as a salted bcrypt hash), profile photo, and Google account identifiers if you
            sign in with Google.
          </li>
          <li>
            <strong>Verification (OTP) Data:</strong> One-time verification codes generated to verify your
            email address or mobile number during sign up and sign in. OTPs are stored solely in hashed form
            and expire automatically.
          </li>
          <li>
            <strong>Delivery &amp; Order Data:</strong> Delivery addresses, pincodes, optional location
            coordinates selected by you, cart items, order history, rental orders, and customer reviews.
          </li>
          <li>
            <strong>Seller &amp; KYC Data:</strong> Shop name, business address, category, operating hours,
            GSTIN (if applicable), PAN number, Aadhaar number, bank account details, IFSC code, and uploaded
            verification documents (shop front photo, PAN card, Aadhaar card, bank proof). Sensitive KYC
            documents are stored using authenticated private cloud storage and accessed only through
            short-lived signed URLs by authorized administrators.
          </li>
          <li>
            <strong>Payment Information:</strong> Online payments are processed securely by{' '}
            <strong>Razorpay</strong>. Bazaario does <strong>not</strong> store your credit/debit card
            numbers, CVV, net banking passwords, or UPI PINs on our servers. We store only transaction
            references, payment IDs, order IDs, amounts, and payment status for reconciliation and refunds.
          </li>
          <li>
            <strong>Technical &amp; Usage Data:</strong> IP address, browser type, device information, log
            timestamps, cookies (including secure HTTP-only authentication cookies), and notification
            preferences.
          </li>
        </ul>
      </PolicySection>

      <PolicySection number="3" title="How We Use Your Information">
        <ul>
          <li>To create, verify, and manage shopper and seller accounts using email/mobile OTP or password.</li>
          <li>To process orders, facilitate fulfillment/delivery by local shops, and handle returns or refunds.</li>
          <li>To process online payments, refunds, and seller payouts securely via Razorpay.</li>
          <li>To verify seller identities, prevent fraud, and maintain marketplace safety and compliance.</li>
          <li>To send transactional emails (OTP codes, welcome alerts, login alerts, order updates, payout and verification notifications) and in-app notifications.</li>
          <li>To provide customer support, resolve disputes, and comply with legal or regulatory obligations.</li>
        </ul>
      </PolicySection>

      <PolicySection number="4" title="Sharing & Disclosure of Information">
        <p>We do <strong>not</strong> sell your personal data. We share information only as necessary with:</p>
        <ul>
          <li>
            <strong>Participating Local Shops (Sellers):</strong> Order details, customer name, delivery
            address, and contact phone required strictly to prepare and fulfill your order.
          </li>
          <li>
            <strong>Payment Partners (Razorpay):</strong> Order amount, payment references, and required
            payer contact information to process payments, detect fraud, and issue refunds.
          </li>
          <li>
            <strong>Infrastructure &amp; Service Providers:</strong> Trusted cloud hosting, PostgreSQL
            database, authenticated image storage (Cloudinary), and transactional email delivery providers,
            bound by confidentiality and security commitments.
          </li>
          <li>
            <strong>Legal Authorities:</strong> When required by applicable law, court order, or valid
            government request.
          </li>
        </ul>
      </PolicySection>

      <PolicySection number="5" title="Cookies & Local Storage">
        <p>
          We use essential HTTP-only cookies and browser storage solely to maintain authenticated sessions,
          remember your selected delivery location and cart items, and keep the platform secure. You can
          control cookies via your browser settings, though disabling essential cookies may prevent login
          and checkout features from working properly.
        </p>
      </PolicySection>

      <PolicySection number="6" title="Data Security & Retention">
        <p>
          We use HTTPS/TLS encryption in transit, hashed passwords and OTPs, role-based access controls,
          CORS protections, and private signed URLs for seller KYC documents. While no online system can
          guarantee absolute security, we continuously maintain reasonable technical and organizational
          safeguards. We retain personal and transaction records only for as long as needed to provide
          services, resolve disputes, and meet statutory accounting or tax obligations.
        </p>
      </PolicySection>

      <PolicySection number="7" title="Your Rights & Account Deletion">
        <p>
          You may request access to, correction of, or deletion of your personal account data (subject to
          mandatory order/tax retention laws) by emailing us at{' '}
          <a href="mailto:connect@bazaario.online" className="font-semibold text-emerald-700 hover:underline">
            connect@bazaario.online
          </a>{' '}
          from your registered email address. We will respond within 7 business days.
        </p>
      </PolicySection>

      <PolicySection number="8" title="Children’s Privacy">
        <p>
          Bazaario is intended for users aged 18 and above. We do not knowingly collect personal information
          from children under 18. If you believe a minor has provided personal data, please contact us so we
          can promptly remove it.
        </p>
      </PolicySection>

      <PolicySection number="9" title="Updates & Grievance Contact">
        <p>
          We may update this Privacy Policy periodically; the revised date will always appear at the top of
          this page. For privacy questions, complaints, or data requests, please reach our support and
          grievance desk at{' '}
          <a href="mailto:connect@bazaario.online" className="font-semibold text-emerald-700 hover:underline">
            connect@bazaario.online
          </a>{' '}
          or visit our{' '}
          <Link href="/contact" className="font-semibold text-emerald-700 hover:underline">
            Contact Us
          </Link>{' '}
          page.
        </p>
      </PolicySection>
    </LegalPageLayout>
  );
}
