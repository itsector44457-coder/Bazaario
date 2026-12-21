'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, KeyRound, ShieldCheck, Loader2, AlertCircle } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import * as authApi from '@/lib/api/auth';
import { useAuthStore } from '@/lib/store/authStore';
import Image from 'next/image';

export default function SetPasswordForm() {
  const router = useRouter();
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => authApi.setPassword(currentPassword, newPassword),
    onSuccess: () => {
      // Force logout after password change — user signs in fresh with new password
      clearAuth();
      router.push('/login?role=seller&passwordChanged=1');
    },
  });

  const passwordStrength = (): { label: string; color: string; width: string } => {
    const p = newPassword;
    if (p.length === 0) return { label: '', color: '', width: '0%' };
    if (p.length < 6) return { label: 'Too short', color: 'bg-rose-500', width: '20%' };
    const hasUpper = /[A-Z]/.test(p);
    const hasLower = /[a-z]/.test(p);
    const hasNumber = /\d/.test(p);
    const hasSpecial = /[^a-zA-Z0-9]/.test(p);
    const score = [hasUpper, hasLower, hasNumber, hasSpecial, p.length >= 10].filter(Boolean).length;
    if (score <= 2) return { label: 'Weak', color: 'bg-orange-400', width: '40%' };
    if (score <= 3) return { label: 'Fair', color: 'bg-amber-400', width: '60%' };
    if (score === 4) return { label: 'Strong', color: 'bg-[#059669]', width: '80%' };
    return { label: 'Very strong', color: 'bg-[#059669]', width: '100%' };
  };

  const strength = passwordStrength();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!currentPassword.trim()) {
      setLocalError('Enter the temporary password from your email.');
      return;
    }
    if (newPassword.length < 8) {
      setLocalError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setLocalError('New passwords do not match.');
      return;
    }
    if (currentPassword === newPassword) {
      setLocalError('New password must be different from your temporary password.');
      return;
    }

    mutation.mutate();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-emerald-50/30 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="relative w-9 h-11">
            <Image src="/Images/logo-cropped.png" alt="Bazaario" fill className="object-contain" />
          </div>
          <span className="text-2xl font-black text-[#064e3b] leading-none">Bazaario</span>
        </div>

        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8 space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto bg-emerald-50 rounded-2xl flex items-center justify-center border border-emerald-100">
              <ShieldCheck className="w-7 h-7 text-[#059669]" />
            </div>
            <h1 className="text-xl font-black text-gray-950">Create your password</h1>
            <p className="text-xs text-gray-500 leading-relaxed">
              Your shop has been approved! Set a secure password to access your seller dashboard.
              Use the temporary password sent to your email.
            </p>
          </div>

          {/* Error */}
          {(localError || mutation.isError) && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
              <p className="text-sm text-rose-700 font-medium">
                {localError ?? (mutation.error instanceof Error ? mutation.error.message : 'Something went wrong. Try again.')}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Temporary password */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                Temporary password (from email)
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter temporary password"
                  className="w-full pl-10 pr-10 py-3 rounded-2xl border border-gray-200 text-sm text-gray-900 outline-none focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/10 transition font-mono"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* New password */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                New password
              </label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="w-full pl-4 pr-10 py-3 rounded-2xl border border-gray-200 text-sm text-gray-900 outline-none focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/10 transition"
                  autoComplete="new-password"
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {/* Strength bar */}
              {newPassword.length > 0 && (
                <div className="space-y-1">
                  <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${strength.color}`}
                      style={{ width: strength.width }}
                    />
                  </div>
                  <p className={`text-[11px] font-semibold ${strength.color.replace('bg-', 'text-')}`}>
                    {strength.label}
                  </p>
                </div>
              )}
            </div>

            {/* Confirm password */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                Confirm new password
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className={`w-full pl-4 pr-10 py-3 rounded-2xl border text-sm text-gray-900 outline-none focus:ring-2 transition ${
                    confirmPassword && confirmPassword !== newPassword
                      ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                      : confirmPassword && confirmPassword === newPassword
                        ? 'border-emerald-300 focus:border-[#059669] focus:ring-[#059669]/10'
                        : 'border-gray-200 focus:border-[#059669] focus:ring-[#059669]/10'
                  }`}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPassword && confirmPassword !== newPassword && (
                <p className="text-[11px] text-rose-600 font-semibold">Passwords do not match</p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={mutation.isPending}
              className="w-full bg-[#059669] hover:bg-[#047857] disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-2xl text-sm transition flex items-center justify-center gap-2 shadow-sm mt-2"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving password…
                </>
              ) : (
                'Set password & sign in'
              )}
            </button>
          </form>

          <p className="text-center text-[11px] text-gray-400">
            Trouble with your temporary password?{' '}
            <a href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? 'support@bazaario.in'}`} className="text-[#059669] font-semibold hover:underline">
              Contact support
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
