import AdminPaymentsView from '@/components/admin/AdminPaymentsView';

export const metadata = {
  title: 'Payments — Bazaario Admin',
  description: 'Razorpay payment history — orders aur subscriptions ki full detail',
};

export default function AdminPaymentsPage() {
  return <AdminPaymentsView />;
}
