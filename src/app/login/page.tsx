import AuthLayout from '@/components/auth/AuthLayout';
import LoginForm from '@/components/auth/LoginForm';

export default function LoginPage() {
  return (
    <AuthLayout activeTab="login" role="shopper">
      <LoginForm initialRole="shopper" />
    </AuthLayout>
  );
}
