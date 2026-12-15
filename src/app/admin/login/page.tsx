import AuthLayout from '@/components/auth/AuthLayout';
import LoginForm from '@/components/auth/LoginForm';

export default function AdminLoginPage() {
  return (
    <AuthLayout activeTab="login" role="admin">
      <LoginForm initialRole="admin" />
    </AuthLayout>
  );
}
