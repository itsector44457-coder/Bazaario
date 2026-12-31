'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, Package, MessageSquare, MapPin, Heart, User as UserIcon, Store } from 'lucide-react';
import { logout, requestSellerConversion } from '@/lib/api/auth';
import { ApiError } from '@/lib/api/client';
import { useUpdateMe } from '@/lib/hooks/useUsers';
import { useAuthStore } from '@/lib/store/authStore';

export default function AccountSettingsSectionView({ className = '' }: { className?: string }) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const updateMe = useUpdateMe();

  const [name, setName] = useState(user?.name ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url ?? '');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [sellerRequestedAt, setSellerRequestedAt] = useState<string | null>(
    user?.seller_requested_at ?? null
  );
  const [sellerSending, setSellerSending] = useState(false);
  const [sellerError, setSellerError] = useState<string | null>(null);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    if (name.trim().length < 2) {
      setFormError('Name must be at least 2 characters.');
      return;
    }
    updateMe.mutate(
      {
        name: name.trim(),
        ...(avatarUrl.trim() ? { avatar_url: avatarUrl.trim() } : {}),
      },
      {
        onSuccess: () => setFormSuccess('Profile updated.'),
        onError: (error) => setFormError(error instanceof Error ? error.message : 'Profile update failed.'),
      }
    );
  };

  const handleSellerRequest = async () => {
    setSellerSending(true);
    setSellerError(null);
    try {
      const res = await requestSellerConversion();
      setSellerRequestedAt(res.requested_at);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'REQUEST_PENDING') {
        // Already requested earlier — show the "request sent" state.
        setSellerRequestedAt(new Date().toISOString());
      } else {
        setSellerError(
          err instanceof Error ? err.message : 'Request bhejna fail ho gaya. Please try again.'
        );
      }
    } finally {
      setSellerSending(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      clearAuth();
      router.push('/login');
    }
  };

  return (
    <div className={`space-y-6 ${className}`}>
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">Account settings</h1>
        <p className="text-xs text-gray-500 mt-1 font-medium">Manage your shopper profile and account session.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="bg-white rounded-3xl border border-gray-100 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-[#edf5f0] flex items-center justify-center">
              {avatarUrl || user?.avatar_url ? (
                <Image src={avatarUrl || user?.avatar_url || ''} alt="Profile" fill unoptimized sizes="64px" className="object-cover" />
              ) : (
                <UserIcon className="w-7 h-7 text-[#059669]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-gray-950 truncate">{user?.name ?? 'Bazaario Shopper'}</p>
              <p className="text-xs text-gray-500 truncate">{user?.phone ? `+91 ${user.phone}` : user?.email ?? 'Local member'}</p>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Role: {user?.role ?? 'shopper'}
                {user?.created_at ? ` · member since ${new Date(user.created_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}` : ''}
              </p>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-3 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-gray-500 mb-1">Display name</label>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full rounded-xl border border-gray-200 px-3 py-2 font-semibold text-gray-900 outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-500 mb-1">Avatar image URL</label>
              <input
                value={avatarUrl}
                onChange={(event) => setAvatarUrl(event.target.value)}
                placeholder="https://…"
                className="w-full rounded-xl border border-gray-200 px-3 py-2 font-mono text-[11px] text-gray-800 outline-none focus:border-emerald-500"
              />
            </div>

            {(formError || updateMe.isError) && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
                {formError || (updateMe.error instanceof Error ? updateMe.error.message : 'Update failed.')}
              </p>
            )}
            {formSuccess && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-700">{formSuccess}</p>
            )}

            <button
              type="submit"
              disabled={updateMe.isPending}
              className="w-full py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-50 text-white font-black text-xs transition"
            >
              {updateMe.isPending ? 'Saving…' : 'Save profile'}
            </button>
          </form>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="w-full py-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50 font-black text-xs flex items-center justify-center gap-1.5 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isLoggingOut ? 'Signing out…' : 'Log out of this account'}</span>
          </button>
        </section>

        <section className="bg-white rounded-3xl border border-gray-100 p-5 shadow-2xs space-y-3">
          <h2 className="text-sm font-extrabold text-gray-950">Account shortcuts</h2>
          {[
            { href: '/orders', label: 'My orders & tracking', icon: Package },
            { href: '/orders#wishlist', label: 'Wishlist', icon: Heart },
            { href: '/messages', label: 'Messages with shops', icon: MessageSquare },
            { href: '/checkout', label: 'Delivery addresses at checkout', icon: MapPin },
          ].map((shortcut) => {
            const Icon = shortcut.icon;
            return (
              <Link
                key={shortcut.href}
                href={shortcut.href}
                className="flex items-center justify-between rounded-2xl border border-gray-100 bg-slate-50/60 px-4 py-3 text-xs font-bold text-gray-800 hover:border-emerald-200 hover:text-emerald-700 transition"
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  {shortcut.label}
                </span>
                <span className="text-gray-300">›</span>
              </Link>
            );
          })}
          <p className="text-[11px] text-gray-400">
            Need help with an order? Open the order and use Track or Chat — sellers respond inside Messages.
          </p>

          {user?.role === 'shopper' && (
            <div className="border-t border-gray-100 pt-4 mt-1">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-gray-950">
                <Store className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                Sell on Bazaario
              </h3>
              <p className="text-[11px] text-gray-500 mt-1.5 leading-relaxed">
                Want to sell your products? Request a seller account — our team will convert
                this account and email your seller login credentials. You will then complete
                the shop registration form for approval.
              </p>
              {sellerRequestedAt ? (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] font-semibold text-amber-800 mt-3">
                  Request sent — our team is reviewing it. You will receive a login email
                  once your seller account is ready.
                </p>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void handleSellerRequest()}
                    disabled={sellerSending}
                    className="w-full py-2.5 rounded-xl border border-emerald-600 text-emerald-700 hover:bg-emerald-50 disabled:opacity-50 font-black text-xs transition mt-3"
                  >
                    {sellerSending ? 'Sending request…' : 'Request seller account'}
                  </button>
                  {sellerError && (
                    <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-700 mt-2">
                      {sellerError}
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
