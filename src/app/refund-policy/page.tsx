import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPageLayout, { PolicySection } from '@/components/legal/LegalPageLayout';

export const metadata: Metadata = {
  title: 'Cancellation & Refund Policy',
  description:
    'Order cancellation, return eligibility, and refund processing timelines (5–7 business days via Razorpay) on Bazaario (bazaario.online).',
  alternates: { canonical: 'https://bazaario.online/refund-policy' },
  openGraph: {
    title: 'Cancellation & Refund Policy | Bazaario',
    description: 'Cancellation, return, and refund rules for orders placed on Bazaario.',
    url: 'https://bazaario.online/refund-policy',
  },
};

export default function RefundPolicyPage() {
  return (
    <LegalPageLayout
      activeKey="refund"
      badge="Legal & Compliance"
      title="Cancellation & Refund Policy"
      subtitle="Clear rules for cancelling orders, reporting damaged or wrong items, and receiving refunds on Bazaario."
    >
      <PolicySection number="1" title="Order Cancellations by Shoppers">
        <ul>
          <li>
            You may cancel an order directly from <strong>My Orders</strong> or{' '}
            <strong>Track Order</strong> at any time <strong>before</strong> the Seller confirms, packs, or
            dispatches the order.
          </li>
          <li>
            Once an order has been marked <strong>Packed</strong>, <strong>Shipped</strong>, or{' '}
            <strong>Out for Delivery</strong>, self-service cancellation may no longer be available. For
            urgent requests, please email{' '}
            <a href="mailto:connect@bazaario.online" className="font-semibold text-emerald-700 hover:underline">
              connect@bazaario.online
            </a>{' '}
            with your Order ID immediately.
          </li>
          <li>
            For prepaid orders cancelled prior to dispatch, 100% of the paid order value is eligible for a
            refund to the original payment method.
          </li>
        </ul>
      </PolicySection>

      <PolicySection number="2" title="Order Cancellations by Sellers or Bazaario">
        <p>
          Occasionally, an order may be cancelled by the Seller or Bazaario due to item unavailability,
          unserviceable delivery location, pricing errors, or payment/fraud checks. Orders that remain
          unpaid beyond <strong>30 minutes</strong> may be automatically cancelled. For any prepaid order
          cancelled by us or the Seller, a <strong>full refund</strong> is initiated automatically.
        </p>
      </PolicySection>

      <PolicySection number="3" title="Returns & Damaged / Wrong Items">
        <p>You are eligible to request a return, replacement, or refund if:</p>
        <ul>
          <li>The item arrived physically damaged, defective, or expired.</li>
          <li>You received the wrong product, variant, or missing items compared to your invoice.</li>
        </ul>
        <p>
          Please raise a return/refund request within <strong>48 hours of delivery</strong> by emailing{' '}
          <a href="mailto:connect@bazaario.online" className="font-semibold text-emerald-700 hover:underline">
            connect@bazaario.online
          </a>{' '}
          with your <strong>Order ID</strong>, a brief description, and clear photos/unboxing evidence of
          the item and packaging. Returned items must be unused and in their original packaging with tags
          and accessories (unless damaged on arrival).
        </p>
      </PolicySection>

      <PolicySection number="4" title="Non-Returnable Items">
        <p>Unless damaged, expired, or incorrect at delivery, the following items cannot be returned:</p>
        <ul>
          <li>Perishable groceries, fresh produce, bakery items, dairy, and prepared foods.</li>
          <li>Personal care, hygiene, opened cosmetics, medicines, and innerwear items.</li>
          <li>Customized or made-to-order goods and items explicitly marked &ldquo;non-returnable&rdquo; on the product page.</li>
        </ul>
      </PolicySection>

      <PolicySection number="5" title="Refund Processing Method & Timeline">
        <ul>
          <li>
            <strong>Prepaid Orders (Razorpay — UPI / Cards / Net Banking / Wallets):</strong> Once a
            cancellation or return is approved, refunds are initiated to your{' '}
            <strong>original payment method</strong> within <strong>1–2 business days</strong> and
            typically reflect in your bank/card/UPI account within{' '}
            <strong>5–7 business days</strong> depending on your bank&apos;s settlement cycle.
          </li>
          <li>
            <strong>Failed / Duplicate Payments:</strong> If money was debited from your account but the
            order failed, Razorpay automatically reverses the charge within{' '}
            <strong>5–7 business days</strong>. If not reflected after 7 business days, email us with the
            payment reference ID.
          </li>
          <li>
            <strong>Cash on Delivery (COD) Orders:</strong> Approved refunds for eligible COD returns are
            processed via bank transfer / UPI within <strong>5–7 business days</strong> after verification
            of your payout details.
          </li>
          <li>
            <strong>Rental Security Deposits:</strong> Refundable deposits are released within{' '}
            <strong>3–5 business days</strong> after the rented item is returned and inspected in good
            condition.
          </li>
        </ul>
      </PolicySection>

      <PolicySection number="6" title="Late or Missing Refunds">
        <p>
          If you have not received an approved refund after 7 business days, first check your bank
          statement or UPI app history, then contact your bank or card issuer as posting times vary. If you
          still need help, contact us at{' '}
          <a href="mailto:connect@bazaario.online" className="font-semibold text-emerald-700 hover:underline">
            connect@bazaario.online
          </a>{' '}
          or visit our{' '}
          <Link href="/contact" className="font-semibold text-emerald-700 hover:underline">
            Contact Us
          </Link>{' '}
          page with your Order ID.
        </p>
      </PolicySection>
    </LegalPageLayout>
  );
}
