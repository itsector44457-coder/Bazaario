'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import RoleSelector, { UserRole } from './RoleSelector';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
  RefreshCw,
  ShieldCheck,
  Store,
} from 'lucide-react';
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
  const [step, setStep] = useState<'details' | 'otp'>('details');
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [shopName, setShopName] = useState('');
  const [area, setArea] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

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

  const handleRoleSelect = (newRole: UserRole) => {
    setRole(newRole);
    setStep('details');
    setOtp('');
    setDevOtpHint(null);
    setErrorMsg(null);
    setStatusMsg(null);
  };

  const targetRole: 'shopper' | 'seller' = role === 'seller' ? 'seller' : 'shopper';

  const requestSignupOtp = async (cleanEmail: string, cleanPhone: string) => {
    const res = await authApi.sendEmailOtp({
      email: cleanEmail,
      purpose: 'signup',
      role: targetRole,
      name: fullName.trim() || undefined,
      phone: cleanPhone,
    });
    setDevOtpHint(res.devOtp ?? null);
    setResendIn(res.cooldownSeconds || 30);
    setStatusMsg(`We sent a 6-digit verification code to ${cleanEmail}.`);
  };

  const handleSendOtpStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreeTerms) {
      setErrorMsg('Please agree to the Terms of Service and Privacy Policy.');
      return;
    }
    setErrorMsg(null);
    setStatusMsg(null);

    const cleanPhone = mobile.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      await requestSignupOtp(cleanEmail, cleanPhone);
      setOtp('');
      setStep('otp');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send verification OTP.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendIn > 0 || isResending) return;
    setErrorMsg(null);
    setIsResending(true);
    try {
      const cleanPhone = mobile.replace(/\D/g, '').slice(-10);
      const cleanEmail = email.trim().toLowerCase();
      await requestSignupOtp(cleanEmail, cleanPhone);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not resend verification OTP.');
    } finally {
      setIsResending(false);
    }
  };

  const handleVerifyAndCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanOtp = otp.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      setErrorMsg('Please enter the 6-digit verification code from your email.');
      return;
    }

    setIsSubmitting(true);
    try {
      const cleanPhone = mobile.replace(/\D/g, '').slice(-10);
      const cleanEmail = email.trim().toLowerCase();

      const auth = await authApi.register({
        name: fullName.trim(),
        email: cleanEmail,
        phone: cleanPhone,
        password,
        role: targetRole,
        otp: cleanOtp,
      });

      setAuth(auth.user, auth.accessToken);
      if (targetRole === 'shopper') await syncGuestCartToServer();

      if (onSuccess) {
        onSuccess(targetRole);
      } else {
        const query =
          targetRole === 'seller' && shopName.trim()
            ? `?shop=${encodeURIComponent(shopName.trim())}&area=${encodeURIComponent(area)}`
            : '';
        router.push(`${roleRedirects[targetRole]}${query}`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to verify OTP and create account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`w-full space-y-6 ${className}`}>
      <div className="space-y-1">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
          {step === 'otp' ? 'Verify your email' : 'Create your account'}
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 font-medium">
          {step === 'otp'
            ? `Enter the 6-digit OTP sent to complete your ${roleLabels[role]} signup`
            : `Create your ${roleLabels[role]} account with email OTP verification`}
        </p>
      </div>

      {allowRoleSelection && step === 'details' && (
        <RoleSelector selectedRole={role} onSelectRole={handleRoleSelect} />
      )}

      {errorMsg && (
        <div role="alert" className="flex items-start gap-2.5 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {step === 'details' ? (
        <form onSubmit={handleSendOtpStep} className="space-y-4 pt-1">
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
            <div className="relative flex items-center rounded-2xl border border-gray-200 overflow-hidden focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-500/15 bg-white transition">
              <Mail className="w-4 h-4 text-gray-400 ml-3.5 shrink-0" />
              <input
                id="signup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-2.5 py-2.5 text-xs sm:text-sm text-gray-900 placeholder-gray-400 focus:outline-none"
              />
            </div>
            <p className="text-[11px] text-gray-400">
              We&apos;ll send a 6-digit verification code to this email.
            </p>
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
              <Link href="/terms-and-conditions" target="_blank" className="font-bold text-[#059669] hover:underline">Terms &amp; Conditions</Link>{' '}
              and{' '}
              <Link href="/privacy-policy" target="_blank" className="font-bold text-[#059669] hover:underline">Privacy Policy</Link>
            </label>
          </div>

          <button
            id="signup-submit"
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#059669] hover:bg-[#047857] active:scale-[0.98] text-white py-3 rounded-2xl font-bold text-xs sm:text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
          >
            <span>{isSubmitting ? 'Sending verification code...' : 'Send Email OTP & Continue'}</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyAndCreate} className="space-y-4 pt-1">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Email verification code sent</span>
            </div>
            <p className="text-xs text-emerald-800/90 leading-relaxed">
              {statusMsg || `We sent a 6-digit code to ${email.trim().toLowerCase()}.`} Check your inbox (and spam folder) — the code expires in 10 minutes.
            </p>
          </div>

          {devOtpHint && (
            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Dev mode OTP (SMTP off): <strong className="font-mono">{devOtpHint}</strong></span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="signup-otp" className="block text-xs font-bold text-gray-800">
              6-Digit Email OTP
            </label>
            <input
              id="signup-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              autoFocus
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              className="w-full px-4 py-3 text-center font-mono text-2xl font-extrabold tracking-[0.55em] pl-[0.85em] border border-gray-200 rounded-2xl focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 bg-white text-gray-900 placeholder-gray-300"
            />
          </div>

          <button
            id="signup-verify-submit"
            type="submit"
            disabled={isSubmitting || otp.length !== 6}
            className="w-full bg-[#059669] hover:bg-[#047857] active:scale-[0.98] text-white py-3 rounded-2xl font-bold text-xs sm:text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <span>{isSubmitting ? 'Verifying & creating account...' : `Verify & Create ${roleLabels[role]} Account`}</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </button>

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setStep('details');
                setOtp('');
                setErrorMsg(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-gray-900 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Edit details
            </button>
            <button
              type="button"
              disabled={resendIn > 0 || isResending}
              onClick={handleResendOtp}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#059669] hover:text-[#047857] disabled:text-gray-400 cursor-pointer disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isResending ? 'animate-spin' : ''}`} />
              {resendIn > 0 ? `Resend code (${resendIn}s)` : isResending ? 'Sending...' : 'Resend OTP'}
            </button>
          </div>
        </form>
      )}

      {role !== 'admin' && step === 'details' && (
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
