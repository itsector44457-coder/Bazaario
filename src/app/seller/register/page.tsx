import AuthLayout from '@/components/auth/AuthLayout';
import SignUpForm from '@/components/auth/SignUpForm';

export default function SellerRegisterPage() {
  return (
    <AuthLayout activeTab="signup" role="seller">
      <SignUpForm initialRole="seller" />
    </AuthLayout>
  );
}
