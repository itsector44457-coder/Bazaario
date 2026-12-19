'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import RoleSelector, { UserRole } from './RoleSelector';
import { Eye, EyeOff, Smartphone, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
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

export default function LoginForm({
  onSuccess,
  className = '',
  initialRole = 'shopper',
  allowRoleSelection = false,
}: LoginFormProps) {
  const [role, setRole] = useState<UserRole>(initialRole);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOtpMode, setIsOtpMode] = useState(false);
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
    seller: '/seller/products',
    admin: '/admin/dashboard',
  };

  const handleRoleSelect = (newRole: UserRole) => {
    setRole(newRole);
    setErrorMsg(null);
    setOtp('');
    setOtpSent(false);
    setDevOtpHint(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      if (isOtpMode) {
        const cleanPhone = identifier.replace(/\D/g, '').slice(-10);
        if (cleanPhone.length !== 10) {
          throw new Error('Please enter a valid 10-digit mobile number.');
        }

        if (!otpSent) {
          const res = await authApi.sendOtp(cleanPhone);
          setOtpSent(true);
          if (res.devOtp) setDevOtpHint(res.devOtp);
          setIsSubmitting(false);
          return;
        }

        const auth = await authApi.verifyOtp(cleanPhone, otp.trim(), role);
        if (auth.user.role !== role) {
          throw new Error('This account cannot sign in through this portal.');
        }
        setAuth(auth.user, auth.accessToken);
        if (role === 'shopper') await syncGuestCartToServer();
        const targetRole = auth.user.role;
        if (onSuccess) onSuccess(targetRole);
        else router.push(roleRedirects[targetRole]);
      } else {
        const auth = await authApi.login({
          identifier: identifier.trim(),
          password,
          role,
        });
        if (auth.user.role !== role) {
          throw new Error('This account cannot sign in through this portal.');
        }
        setAuth(auth.user, auth.accessToken);
        if (role === 'shopper') await syncGuestCartToServer();
        const targetRole = auth.user.role;
        if (onSuccess) onSuccess(targetRole);
        else router.push(roleRedirects[targetRole]);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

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

      {errorMsg && (
        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {devOtpHint && isOtpMode && otpSent && (
        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Dev OTP sent! Use code: <strong className="font-mono">{devOtpHint}</strong> (or 123456)</span>
        </div>
      )}

      {/* Form Fields */}
      <form onSubmit={handleSubmit} className="space-y-4 pt-1">
        {/* Mobile Number or Email */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-gray-800">
            {isOtpMode ? '10-digit mobile number' : 'Mobile number or email'}
          </label>
          <div className="flex rounded-2xl border border-gray-200 overflow-hidden focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-500/15 bg-white transition">
            <span className="bg-gray-50/80 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-gray-700 border-r border-gray-200 flex items-center select-none">
              +91
            </span>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={isOtpMode ? '9820144518' : 'Enter mobile or email'}
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm text-gray-900 placeholder-gray-400 focus:outline-none"
            />
          </div>
        </div>

        {/* OTP field when sent */}
        {isOtpMode && otpSent && (
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-gray-800">
              6-Digit OTP
            </label>
            <input
              type="text"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter 6-digit OTP"
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-gray-200 rounded-2xl focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 bg-white text-gray-900"
            />
          </div>
        )}

        {/* Password */}
        {!isOtpMode && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-gray-800">
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setIsOtpMode(true);
                  setOtpSent(false);
                }}
                disabled={role === 'admin'}
                className="text-xs font-bold text-[#059669] hover:text-[#047857] transition"
              >
                {role === 'admin' ? 'Password required' : 'Use OTP?'}
              </button>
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
          <div className="flex justify-end pt-0.5">
            <Link
              href={role === 'seller' ? '/seller/register' : '/signup'}
              className="text-xs font-bold text-[#059669] hover:underline"
            >
              {role === 'seller' ? 'New seller? Create an account' : 'New user? Sign up'}
            </Link>
          </div>
        )}

        {/* Primary Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-[#059669] hover:bg-[#047857] disabled:opacity-60 active:scale-[0.98] text-white py-3 rounded-2xl font-bold text-xs sm:text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>
            {isSubmitting
              ? 'Verifying...'
              : isOtpMode
              ? otpSent
                ? `Verify OTP & Continue as ${roleLabels[role]}`
                : 'Send OTP'
              : `Continue as ${roleLabels[role]}`}
          </span>
          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
        </button>

        {/* Secondary Button: Login with OTP instead */}
        {role !== 'admin' && <button
          type="button"
          onClick={() => {
            setIsOtpMode(!isOtpMode);
            setOtpSent(false);
            setErrorMsg(null);
            if (!isOtpMode && identifier.includes('@')) {
              setIdentifier('9820144518');
            }
          }}
          className="w-full bg-white hover:bg-gray-50 border border-gray-200 active:scale-[0.98] text-gray-800 py-2.5 rounded-2xl font-semibold text-xs sm:text-sm shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <Smartphone className="w-4 h-4 text-[#059669]" />
          <span>{isOtpMode ? 'Login with Password instead' : 'Login with OTP instead'}</span>
        </button>}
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
