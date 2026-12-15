import AuthLayout from '@/components/auth/AuthLayout';
import LoginForm from '@/components/auth/LoginForm';

export default function SellerLoginPage() {
  return (
    <AuthLayout activeTab="login" role="seller">
      <LoginForm initialRole="seller" />
    </AuthLayout>
  );
}
