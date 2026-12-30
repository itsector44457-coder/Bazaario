/**
 * Single source of truth for FAQ content.
 *
 * Every answer states only behavior that is verifiable in this codebase or
 * on the live UI (checkout delivery-charge logic, payment methods offered at
 * checkout, existing routes/policies). Do not add pricing promises, delivery
 * time guarantees, earnings claims, or policy terms here without verifying
 * them against the product first. The FAQ page and its FAQPage JSON-LD are
 * both generated from this array so visible text and schema always match.
 */
export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'What is Bazaario?',
    answer:
      'Bazaario is a hyperlocal marketplace that lets you shop from nearby local stores through one website. Local shops list their products on Bazaario — groceries, daily essentials, electronics, fashion, medicines and more — and orders are delivered from those stores to your address.',
  },
  {
    question: 'How do I place an order on Bazaario?',
    answer:
      'Browse local shops or search for a product, add items to your cart, choose a delivery address, and complete checkout. You can review and track your orders from your account once the order is placed.',
  },
  {
    question: 'What are the delivery charges?',
    answer:
      'The delivery charge is ₹39 per order, and delivery is completely free on orders of ₹499 and above. The exact charge is always shown in your cart and at checkout before you pay.',
  },
  {
    question: 'How can I pay on Bazaario?',
    answer:
      'Bazaario supports secure online payment through Razorpay, including UPI, cards and net banking. Payments are processed on Razorpay’s secure checkout.',
  },
  {
    question: 'How do I track my order?',
    answer:
      'After signing in, open the Orders or Order Tracking section to see the current status of your orders, from confirmation through delivery.',
  },
  {
    question: 'Can I cancel or return an order?',
    answer:
      'Cancellation and refund rules depend on the stage of the order and are explained in our Refund & Cancellation Policy. Please review that policy, or contact our support team for help with a specific order.',
  },
  {
    question: 'How long will delivery take?',
    answer:
      'Delivery time depends on the shop and your location. Where a shop offers delivery, timelines can vary by area and order size — if you need a specific timeline, please check during checkout or contact the shop or our support team.',
  },
  {
    question: 'I own a shop. How can I sell on Bazaario?',
    answer:
      'Shop owners can register through the seller registration page and complete the shop verification process. After approval, your shop and products become discoverable to nearby customers on Bazaario.',
  },
  {
    question: 'Can I rent products on Bazaario?',
    answer:
      'Yes. Bazaario also lists products available for rent from local shops. Open the Rental section to browse rental items near you and book them.',
  },
  {
    question: 'Which areas does Bazaario serve?',
    answer:
      'Bazaario works with local shops across many neighbourhoods. Availability depends on the stores near your address — search your area on Bazaario to see the shops and products available to you.',
  },
  {
    question: 'How do I contact Bazaario support?',
    answer:
      'Email us at connect@bazaario.online, or use the Contact page. For order, payment or refund help, please mention your order details so we can assist you faster.',
  },
];
