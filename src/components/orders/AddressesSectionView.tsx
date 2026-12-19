'use client';

import React, { useState } from 'react';
import { MapPin, Plus, Trash2 } from 'lucide-react';
import { useAddAddress, useAddresses, useDeleteAddress } from '@/lib/hooks/useUsers';
import { useAuthStore } from '@/lib/store/authStore';
import Link from 'next/link';

const EMPTY_FORM = { label: 'Home', address_line: '', city: '', pincode: '', is_default: false };

export default function AddressesSectionView({ className = '' }: { className?: string }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const addressesQuery = useAddresses();
  const addAddress = useAddAddress();
  const deleteAddress = useDeleteAddress();
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const addresses = addressesQuery.data ?? [];

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    if (!form.address_line.trim() || form.address_line.trim().length < 5) {
      setFormError('Address line must be at least 5 characters.');
      return;
    }
    if (!form.city.trim()) {
      setFormError('City is required.');
      return;
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      setFormError('Pincode must be 6 digits.');
      return;
    }
    addAddress.mutate(
      {
        label: form.label.trim() || 'Home',
        address_line: form.address_line.trim(),
        city: form.city.trim(),
        pincode: form.pincode.trim(),
        is_default: form.is_default,
      },
      {
        onSuccess: () => {
          setForm(EMPTY_FORM);
          setFormSuccess('Address saved to your account.');
        },
        onError: (error) => setFormError(error instanceof Error ? error.message : 'Address could not be saved.'),
      }
    );
  };

  if (!isAuthenticated) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center space-y-3">
        <h2 className="text-xl font-extrabold text-gray-900">Sign in to manage addresses</h2>
        <Link href="/login" className="inline-flex items-center px-6 py-2.5 rounded-xl bg-[#059669] text-white text-xs font-bold">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">Addresses</h1>
        <p className="text-xs text-gray-500 mt-1 font-medium">
          Saved delivery addresses are applied automatically at checkout.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="space-y-3">
          {addressesQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2].map((n) => <div key={n} className="h-28 rounded-3xl bg-white border border-gray-100 animate-pulse" />)}
            </div>
          ) : addressesQuery.isError ? (
            <div role="alert" className="bg-white rounded-3xl border border-rose-100 p-6 text-center text-sm text-rose-700">
              <p>{addressesQuery.error instanceof Error ? addressesQuery.error.message : 'Addresses could not be loaded.'}</p>
              <button type="button" onClick={() => addressesQuery.refetch()} className="mt-2 font-bold underline">Try again</button>
            </div>
          ) : addresses.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-gray-100 text-gray-500">
              <MapPin className="w-6 h-6 mx-auto text-gray-300" aria-hidden="true" />
              <p className="font-bold text-sm text-gray-800 mt-3">No saved addresses yet.</p>
              <p className="text-xs text-gray-400 mt-1">Add your first delivery address using the form.</p>
            </div>
          ) : (
            addresses.map((address) => (
              <article key={address.id} className="bg-white rounded-3xl border border-gray-100 p-4 shadow-2xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-gray-950">{address.label}</span>
                      {address.is_default && (
                        <span className="text-[10px] font-black rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5">Default</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 font-medium mt-1">{address.address_line}</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">{address.city} · {address.pincode}</p>
                  </div>
                  <button
                    type="button"
                    disabled={deleteAddress.isPending}
                    onClick={() => deleteAddress.mutate(address.id)}
                    className="rounded-xl border border-gray-200 text-gray-400 hover:text-rose-600 hover:border-rose-200 p-2 transition disabled:opacity-50"
                    aria-label={`Delete ${address.label} address`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))
          )}
        </section>

        <section className="bg-white rounded-3xl border border-gray-100 p-5 shadow-2xs space-y-4 lg:sticky lg:top-6">
          <h2 className="text-sm font-extrabold text-gray-950">Add a new address</h2>
          <form onSubmit={submit} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 mb-1">Label</label>
                <input
                  value={form.label}
                  onChange={(event) => setForm((prev) => ({ ...prev, label: event.target.value }))}
                  placeholder="Home / Office"
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 font-semibold text-gray-900 outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-500 mb-1">Pincode</label>
                <input
                  value={form.pincode}
                  onChange={(event) => setForm((prev) => ({ ...prev, pincode: event.target.value.replace(/\D/g, '').slice(0, 6) }))}
                  placeholder="400053"
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 font-semibold text-gray-900 outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-500 mb-1">Address line</label>
              <textarea
                value={form.address_line}
                onChange={(event) => setForm((prev) => ({ ...prev, address_line: event.target.value }))}
                rows={2}
                placeholder="Flat / Building / Street / Area"
                className="w-full rounded-xl border border-gray-200 px-3 py-2 font-medium text-gray-900 outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-500 mb-1">City</label>
              <input
                value={form.city}
                onChange={(event) => setForm((prev) => ({ ...prev, city: event.target.value }))}
                placeholder="Mumbai"
                className="w-full rounded-xl border border-gray-200 px-3 py-2 font-semibold text-gray-900 outline-none focus:border-emerald-500"
              />
            </div>
            <label className="flex items-center gap-2 font-bold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_default}
                onChange={(event) => setForm((prev) => ({ ...prev, is_default: event.target.checked }))}
                className="rounded text-emerald-600 focus:ring-0"
              />
              <span>Use as default delivery address</span>
            </label>

            {(formError || addAddress.isError) && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
                {formError || (addAddress.error instanceof Error ? addAddress.error.message : 'Save failed.')}
              </p>
            )}
            {formSuccess && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-700">{formSuccess}</p>
            )}

            <button
              type="submit"
              disabled={addAddress.isPending}
              className="w-full py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{addAddress.isPending ? 'Saving…' : 'Save address'}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
