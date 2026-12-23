'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import RoleSelector, { UserRole } from './RoleSelector';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import * as authApi from '@/lib/api/auth';
import { useAuthStore } from '@/lib/store/authStore';
import { syncGuestCartToServer } from '@/lib/hooks/useCart';
import GoogleAuthButton from './GoogleAuthButton';

interface LoginFormProps {
  onSuccess?: (role: UserRole) => void;
  className?: string;
  initialRole?: UserRole;
  allowRoleSelection?: boolean;
}

type LoginMode = 'password' | 'email_otp' | 'phone_otp';

export default function LoginForm({
  onSuccess,
  className = '',
  initialRole = 'shopper',
  allowRoleSelection = false,
}: LoginFormProps) {
  const [role, setRole] = useState<UserRole>(initialRole);
  const [mode, setMode] = useState<LoginMode>('password');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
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
    seller: '/seller/products',
    admin: '/admin/dashboard',
  };

  const resetOtpState = () => {
    setOtp('');
    setOtpSent(false);
    setDevOtpHint(null);
    setStatusMsg(null);
    setErrorMsg(null);
    setResendIn(0);
  };

  const handleRoleSelect = (newRole: UserRole) => {
    setRole(newRole);
    if (newRole === 'admin') setMode('password');
    resetOtpState();
  };

  const switchMode = (nextMode: LoginMode) => {
    setMode(nextMode);
    resetOtpState();
    if (nextMode === 'phone_otp' && identifier.includes('@')) {
      setIdentifier('');
    }
    if (nextMode === 'email_otp' && identifier && !identifier.includes('@')) {
      setIdentifier('');
    }
  };

  const completeSignIn = async (auth: { user: { role: UserRole } & Record<string, unknown>; accessToken: string; must_change_password?: boolean }) => {
    if (auth.user.role !== role) {
      throw new Error('This account cannot sign in through this portal.');
    }
    setAuth(auth.user as never, auth.accessToken);
    if (role === 'shopper') await syncGuestCartToServer();

    // Seller approved for first time — force password change
    if ((auth.must_change_password || (auth.user as any)?.must_change_password) && auth.user.role === 'seller') {
      router.push('/set-password');
      return;
    }

    const targetRole = auth.user.role;
    if (onSuccess) onSuccess(targetRole);
    else router.push(roleRedirects[targetRole]);
  };

  const sendActiveOtp = async () => {
    if (mode === 'email_otp') {
      const cleanEmail = identifier.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        throw new Error('Please enter a valid email address.');
      }
      const res = await authApi.sendEmailOtp({
        email: cleanEmail,
        purpose: 'login',
        role: role === 'seller' ? 'seller' : 'shopper',
      });
      setOtpSent(true);
      setDevOtpHint(res.devOtp ?? null);
      setResendIn(res.cooldownSeconds || 30);
      setStatusMsg(`We sent a 6-digit sign-in code to ${cleanEmail}.`);
      return;
    }

    const cleanPhone = identifier.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      throw new Error('Please enter a valid 10-digit mobile number.');
    }
    const res = await authApi.sendOtp(cleanPhone);
    setOtpSent(true);
    setDevOtpHint(res.devOtp ?? null);
    setResendIn(30);
    setStatusMsg(`We sent a 6-digit OTP to +91 ${cleanPhone}.`);
  };

  const handleResend = async () => {
    if (resendIn > 0 || isResending) return;
    setErrorMsg(null);
    setIsResending(true);
    try {
      await sendActiveOtp();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to resend OTP.');
    } finally {
      setIsResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      if (mode === 'email_otp') {
        if (!otpSent) {
          await sendActiveOtp();
          return;
        }
        const cleanEmail = identifier.trim().toLowerCase();
        const cleanOtp = otp.replace(/\D/g, '').slice(0, 6);
        if (cleanOtp.length !== 6) {
          throw new Error('Please enter the 6-digit verification code from your email.');
        }
        const auth = await authApi.verifyEmailOtpLogin(
          cleanEmail,
          cleanOtp,
          role === 'seller' ? 'seller' : 'shopper'
        );
        await completeSignIn(auth as never);
      } else if (mode === 'phone_otp') {
        const cleanPhone = identifier.replace(/\D/g, '').slice(-10);
        if (!otpSent) {
          await sendActiveOtp();
          return;
        }
        const cleanOtp = otp.replace(/\D/g, '').slice(0, 6);
        if (cleanOtp.length !== 6) {
          throw new Error('Please enter the 6-digit OTP.');
        }
        const auth = await authApi.verifyOtp(cleanPhone, cleanOtp, role);
        await completeSignIn(auth as never);
      } else {
        const auth = await authApi.login({
          identifier: identifier.trim(),
          password,
          role,
        });
        await completeSignIn(auth as never);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isOtpMode = mode !== 'password';

  return (
    <div className={`w-full space-y-6 ${className}`}>
      {/* Heading */}
      <div className="space-y-1">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
          Welcome back
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 font-medium">
          Sign in to your {roleLabels[role]} account
        </p>
      </div>

      {/* Role Selector: Shopper / Shop Owner / Admin */}
      {allowRoleSelection && (
        <RoleSelector selectedRole={role} onSelectRole={handleRoleSelect} />
      )}

      {/* Auth Mode Pill for Shopper & Seller */}
      {role !== 'admin' && (
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-gray-100 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => switchMode('email_otp')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 transition cursor-pointer ${
              mode === 'email_otp'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
            Email OTP
          </button>
          <button
            type="button"
            onClick={() => switchMode('password')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 transition cursor-pointer ${
              mode === 'password'
                ? 'bg-white text-gray-900 shadow-xs'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Password
          </button>
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="flex items-start gap-2.5 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {isOtpMode && otpSent && statusMsg && (
        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          <span>
            {statusMsg}{' '}
            {mode === 'email_otp' && 'Check spam/junk folder if it does not arrive within a minute.'}
          </span>
        </div>
      )}

      {devOtpHint && isOtpMode && otpSent && (
        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Dev mode OTP: <strong className="font-mono">{devOtpHint}</strong></span>
        </div>
      )}

      {/* Form Fields */}
      <form onSubmit={handleSubmit} className="space-y-4 pt-1">
        {/* Email / Mobile Identifier */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-gray-800">
            {mode === 'email_otp'
              ? 'Email address'
              : mode === 'phone_otp'
                ? '10-digit mobile number'
                : 'Email or mobile number'}
          </label>
          <div className="flex rounded-2xl border border-gray-200 overflow-hidden focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-500/15 bg-white transition">
            {mode === 'phone_otp' && (
              <span className="bg-gray-50/80 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-gray-700 border-r border-gray-200 flex items-center select-none">
                +91
              </span>
            )}
            {mode === 'email_otp' && (
              <span className="pl-3.5 flex items-center text-gray-400">
                <Mail className="w-4 h-4" />
              </span>
            )}
            <input
              type={mode === 'email_otp' ? 'email' : 'text'}
              required
              readOnly={isOtpMode && otpSent}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={
                mode === 'email_otp'
                  ? 'you@example.com'
                  : mode === 'phone_otp'
                    ? '9876543210'
                    : 'Enter email or mobile number'
              }
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm text-gray-900 placeholder-gray-400 focus:outline-none read-only:bg-gray-50 read-only:text-gray-600"
            />
          </div>
        </div>

        {/* OTP field when sent */}
        {isOtpMode && otpSent && (
          <div className="space-y-2">
            <label htmlFor="login-otp" className="block text-xs font-bold text-gray-800">
              {mode === 'email_otp' ? '6-Digit Email OTP' : '6-Digit Mobile OTP'}
            </label>
            <input
              id="login-otp"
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
            <div className="flex items-center justify-between text-xs pt-0.5">
              <button
                type="button"
                onClick={resetOtpState}
                className="font-bold text-gray-500 hover:text-gray-800 cursor-pointer"
              >
                {mode === 'email_otp' ? 'Change email' : 'Change number'}
              </button>
              <button
                type="button"
                disabled={resendIn > 0 || isResending}
                onClick={handleResend}
                className="inline-flex items-center gap-1 font-bold text-[#059669] hover:text-[#047857] disabled:text-gray-400 cursor-pointer disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isResending ? 'animate-spin' : ''}`} />
                {resendIn > 0 ? `Resend (${resendIn}s)` : isResending ? 'Sending...' : 'Resend OTP'}
              </button>
            </div>
          </div>
        )}

        {/* Password */}
        {mode === 'password' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-gray-800">Password</label>
              {role !== 'admin' && (
                <button
                  type="button"
                  onClick={() => switchMode('email_otp')}
                  className="text-xs font-bold text-[#059669] hover:text-[#047857] transition cursor-pointer"
                >
                  Use Email OTP?
                </button>
              )}
            </div>
            <div className="relative flex items-center rounded-2xl border border-gray-200 overflow-hidden focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-500/15 bg-white transition">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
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
        )}

        {role !== 'admin' && (
          <div className="flex items-center justify-between pt-0.5 text-xs">
            <button
              type="button"
              onClick={() => switchMode(mode === 'phone_otp' ? 'email_otp' : 'phone_otp')}
              className="inline-flex items-center gap-1 font-semibold text-gray-500 hover:text-gray-800 cursor-pointer"
            >
              {mode === 'phone_otp' ? <Mail className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
              {mode === 'phone_otp' ? 'Use Email OTP' : 'Use Mobile OTP'}
            </button>
            <Link
              href={role === 'seller' ? '/seller/register' : '/signup'}
              className="font-bold text-[#059669] hover:underline"
            >
              {role === 'seller' ? 'New seller? Register' : 'New user? Sign up'}
            </Link>
          </div>
        )}

        {/* Primary Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting || (isOtpMode && otpSent && otp.length !== 6)}
          className="w-full bg-[#059669] hover:bg-[#047857] disabled:opacity-60 active:scale-[0.98] text-white py-3 rounded-2xl font-bold text-xs sm:text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>
            {isSubmitting
              ? isOtpMode && !otpSent
                ? 'Sending OTP...'
                : 'Verifying...'
              : isOtpMode
                ? otpSent
                  ? `Verify OTP & Continue as ${roleLabels[role]}`
                  : mode === 'email_otp'
                    ? 'Send Email OTP'
                    : 'Send Mobile OTP'
                : `Continue as ${roleLabels[role]}`}
          </span>
          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
        </button>
      </form>

      {role !== 'admin' && (
        <>
          <div className="flex items-center gap-3 text-xs text-gray-400">
            <span className="h-px flex-1 bg-gray-200" />
            <span>or continue with</span>
            <span className="h-px flex-1 bg-gray-200" />
          </div>
          <GoogleAuthButton role={role} intent="login" onSuccess={onSuccess} />
        </>
      )}

      {role === 'shopper' && (
        <div className="text-center pt-2">
          <p className="text-xs text-gray-500 font-medium">
            Own a shop?{' '}
            <Link href="/seller/login" className="font-bold text-[#059669] hover:underline">
              Seller sign in →
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
