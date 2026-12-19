'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import RoleSelector, { UserRole } from './RoleSelector';
import { Eye, EyeOff, ArrowRight, Store, AlertCircle } from 'lucide-react';
import * as authApi from '@/lib/api/auth';
import { useAuthStore } from '@/lib/store/authStore';
import { syncGuestCartToServer } from '@/lib/hooks/useCart';
import GoogleAuthButton from './GoogleAuthButton';

interface SignUpFormProps {
  initialRole?: UserRole;
  onSuccess?: (role: UserRole) => void;
  className?: string;
  allowRoleSelection?: boolean;
}

export default function SignUpForm({
  initialRole = 'shopper',
  onSuccess,
  className = '',
  allowRoleSelection = false,
}: SignUpFormProps) {
  const [role, setRole] = useState<UserRole>(initialRole);
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [shopName, setShopName] = useState('');
  const [area, setArea] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);

  const roleLabels: Record<UserRole, string> = {
    shopper: 'Shopper',
    seller: 'Shop Owner',
    admin: 'Admin',
  };

  const roleRedirects: Record<UserRole, string> = {
    shopper: '/',
    seller: '/seller-registration',
    admin: '/admin/dashboard',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreeTerms) {
      setErrorMsg('Please agree to the Terms of Service and Privacy Policy.');
      return;
    }
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const cleanPhone = mobile.replace(/\D/g, '').slice(-10);
      if (cleanPhone.length !== 10) {
        throw new Error('Please enter a valid 10-digit mobile number.');
      }

      const auth = await authApi.register({
        name: fullName.trim(),
        email: email.trim() || undefined,
        phone: cleanPhone,
        password,
        role: role === 'seller' ? 'seller' : 'shopper',
      });

      setAuth(auth.user, auth.accessToken);
      if (role === 'shopper') await syncGuestCartToServer();

      if (onSuccess) {
        onSuccess(role);
      } else {
        const query =
          role === 'seller' && shopName.trim()
            ? `?shop=${encodeURIComponent(shopName.trim())}&area=${encodeURIComponent(area)}`
            : '';
        router.push(`${roleRedirects[role]}${query}`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`w-full space-y-6 ${className}`}>
      <div className="space-y-1">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
          Create your account
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 font-medium">
          Create your {roleLabels[role]} account
        </p>
      </div>

      {allowRoleSelection && (
        <RoleSelector selectedRole={role} onSelectRole={setRole} />
      )}

      {errorMsg && (
        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 pt-1">
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-gray-800">Full name</label>
          <input
            id="signup-fullname"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-gray-200 rounded-2xl focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition bg-white text-gray-900 placeholder-gray-400"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-gray-800">Mobile number</label>
          <div className="flex rounded-2xl border border-gray-200 overflow-hidden focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-500/15 bg-white transition">
            <span className="bg-gray-50/80 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-gray-700 border-r border-gray-200 flex items-center select-none shrink-0">
              +91
            </span>
            <input
              id="signup-mobile"
              type="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="9876543210"
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm text-gray-900 placeholder-gray-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-gray-800">Email address</label>
          <input
            id="signup-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-gray-200 rounded-2xl focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition bg-white text-gray-900 placeholder-gray-400"
          />
        </div>

        {role === 'seller' && (
          <div className="p-3.5 bg-emerald-50/60 border border-emerald-200/60 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#084c37]">
              <Store className="w-4 h-4 text-[#059669]" />
              <span>Shop Details</span>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Shop / Store Name</label>
              <input
                id="signup-shopname"
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="Your shop name"
                className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">Neighborhood / Locality</label>
              <input
                id="signup-area"
                type="text"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-gray-800">Create password</label>
          <div className="relative flex items-center rounded-2xl border border-gray-200 overflow-hidden focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-500/15 bg-white transition">
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full px-3.5 py-2.5 pr-10 text-xs sm:text-sm text-gray-900 placeholder-gray-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 p-1 text-gray-400 hover:text-gray-600 transition"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <input
            id="signup-terms"
            type="checkbox"
            checked={agreeTerms}
            onChange={(e) => setAgreeTerms(e.target.checked)}
            className="w-4 h-4 mt-0.5 rounded text-[#059669] focus:ring-emerald-500 accent-[#059669] cursor-pointer shrink-0"
          />
          <label htmlFor="signup-terms" className="text-[11px] text-gray-600 cursor-pointer select-none leading-relaxed">
            I agree to Bazaario&apos;s{' '}
            <a href="#" className="font-bold text-[#059669] hover:underline">Terms of Service</a>{' '}
            and{' '}
            <a href="#" className="font-bold text-[#059669] hover:underline">Privacy Policy</a>
          </label>
        </div>

        <button
          id="signup-submit"
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-[#059669] hover:bg-[#047857] active:scale-[0.98] text-white py-3 rounded-2xl font-bold text-xs sm:text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
        >
          <span>{isSubmitting ? 'Creating Account...' : `Create ${roleLabels[role]} Account`}</span>
          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
        </button>
      </form>

      {role !== 'admin' && (
        <>
          <div className="flex items-center gap-3 text-xs text-gray-400">
            <span className="h-px flex-1 bg-gray-200" />
            <span>or sign up with</span>
            <span className="h-px flex-1 bg-gray-200" />
          </div>
          <GoogleAuthButton role={role} intent="signup" onSuccess={onSuccess} />
        </>
      )}

      <div className="text-center">
        <p className="text-xs text-gray-500 font-medium">
          Already have an account?{' '}
          <Link
            href={role === 'seller' ? '/seller/login' : '/login'}
            className="font-bold text-[#059669] hover:underline"
          >
            Log in →
          </Link>
        </p>
      </div>
    </div>
  );
}
