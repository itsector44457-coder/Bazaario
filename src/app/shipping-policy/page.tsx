import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPageLayout, { PolicySection } from '@/components/legal/LegalPageLayout';

export const metadata: Metadata = {
  title: 'Shipping & Delivery Policy',
  description:
    'Hyperlocal delivery timelines, store pickup options, shipping charges, and tracking information for orders placed on Bazaario (bazaario.online).',
  alternates: { canonical: 'https://bazaario.online/shipping-policy' },
  openGraph: {
    title: 'Shipping & Delivery Policy | Bazaario',
    description: 'Delivery and pickup policy for orders on Bazaario (bazaario.online).',
    url: 'https://bazaario.online/shipping-policy',
  },
};

export default function ShippingPolicyPage() {
  return (
    <LegalPageLayout
      activeKey="shipping"
      badge="Legal & Compliance"
      title="Shipping & Delivery Policy"
      subtitle="Information about how orders from verified local shops are processed, delivered, or prepared for store pickup on Bazaario."
    >
      <PolicySection number="1" title="Fulfillment Model">
        <p>
          Bazaario is a hyperlocal marketplace. Orders are packed and fulfilled directly by the local shop
          you purchase from, using either <strong>Home Delivery</strong> or{' '}
          <strong>Store Pickup</strong> (depending on the options offered by that shop and shown at
          checkout).
        </p>
      </PolicySection>

      <PolicySection number="2" title="Order Processing & Delivery Timelines">
        <ul>
          <li>
            <strong>Order Confirmation:</strong> Shops typically confirm and begin packing orders within{' '}
            <strong>30 minutes to 2 hours</strong> during operating hours.
          </li>
          <li>
            <strong>Hyperlocal Delivery (Same-Day / Next-Day):</strong> For serviceable nearby addresses,
            orders are typically delivered within <strong>2–6 hours (same day)</strong> or within{' '}
            <strong>24–48 hours</strong>, depending on distance, order size, shop timings, and traffic or
            weather conditions.
          </li>
          <li>
            <strong>Standard Courier (Non-Local Orders, if applicable):</strong> Estimated delivery is{' '}
            <strong>3–7 business days</strong> across serviceable Indian pincodes.
          </li>
          <li>
            <strong>Store Pickup:</strong> You will receive a status update (email/in-app) once your order
            is marked <strong>Packed / Ready for Pickup</strong>. Bring your Order ID when collecting the
            order from the store.
          </li>
        </ul>
      </PolicySection>

      <PolicySection number="3" title="Delivery Charges">
        <p>
          Any applicable delivery or handling fee is calculated transparently and displayed{' '}
          <strong>before</strong> you complete payment on the checkout page. Promotional free-delivery
          offers may apply on qualifying order values or participating shops. Store pickup carries no
          delivery fee.
        </p>
      </PolicySection>

      <PolicySection number="4" title="Order Tracking & Notifications">
        <p>
          Every order receives real-time status updates (Placed → Confirmed → Packed → Shipped / Out for
          Delivery → Delivered) visible inside{' '}
          <Link href="/order-tracking" className="font-semibold text-emerald-700 hover:underline">
            Track Order
          </Link>{' '}
          and sent via email and in-app notifications.
        </p>
      </PolicySection>

      <PolicySection number="5" title="Serviceable Locations & Failed Attempts">
        <p>
          Availability depends on the participating Seller&apos;s delivery radius and pincode coverage.
          Please ensure your delivery address and mobile number are accurate at checkout. If a delivery
          cannot be completed because the customer is unreachable or provides an incorrect address, the
          Seller may attempt re-delivery or cancel the order (applicable delivery charges or refund rules
          will follow our{' '}
          <Link href="/refund-policy" className="font-semibold text-emerald-700 hover:underline">
            Cancellation &amp; Refund Policy
          </Link>
          ).
        </p>
      </PolicySection>

      <PolicySection number="6" title="Damaged Packages & Delivery Support">
        <p>
          If an order appears tampered with or damaged upon delivery, please take photos before opening
          and notify us within <strong>48 hours</strong> at{' '}
          <a href="mailto:connect@bazaario.online" className="font-semibold text-emerald-700 hover:underline">
            connect@bazaario.online
          </a>{' '}
          with your Order ID so we can coordinate a replacement or refund promptly.
        </p>
      </PolicySection>
    </LegalPageLayout>
  );
}
