'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { Banknote, CreditCard, Smartphone, Wallet } from 'lucide-react';
import { useOrders } from '@/lib/hooks/useOrders';
import { useAuthStore } from '@/lib/store/authStore';

function formatCurrency(value: number) {
  return `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

function methodIcon(method: string) {
  const normalized = method.toLowerCase();
  if (normalized.includes('cod')) return Banknote;
  if (normalized.includes('upi')) return Smartphone;
  if (normalized.includes('razorpay') || normalized.includes('card')) return CreditCard;
  return Wallet;
}

function methodLabel(method: string) {
  const normalized = method.toLowerCase();
  if (normalized.includes('cod')) return 'Cash on delivery';
  if (normalized.includes('upi')) return 'UPI';
  if (normalized.includes('razorpay')) return 'Razorpay (card / netbanking / wallet)';
  return method.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

interface MethodRecord {
  method: string;
  ordersCount: number;
  totalSpent: number;
  paidOrders: number;
  pendingPayments: number;
  lastUsedAt: string;
}

export default function PaymentMethodsSectionView({ className = '' }: { className?: string }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const ordersQuery = useOrders(1);

  const methods = useMemo<MethodRecord[]>(() => {
    const map = new Map<string, MethodRecord>();
    for (const order of ordersQuery.data?.orders ?? []) {
      const key = order.payment_method || 'unknown';
      const existing = map.get(key) ?? {
        method: key,
        ordersCount: 0,
        totalSpent: 0,
        paidOrders: 0,
        pendingPayments: 0,
        lastUsedAt: order.created_at,
      };
      existing.ordersCount += 1;
      existing.totalSpent += Number(order.total);
      if (order.payment_status === 'paid') existing.paidOrders += 1;
      if (order.payment_status === 'pending') existing.pendingPayments += 1;
      if (new Date(order.created_at) > new Date(existing.lastUsedAt)) existing.lastUsedAt = order.created_at;
      map.set(key, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.ordersCount - a.ordersCount);
  }, [ordersQuery.data]);

  if (!isAuthenticated) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center space-y-3">
        <h2 className="text-xl font-extrabold text-gray-900">Sign in to view payment records</h2>
        <Link href="/login" className="inline-flex items-center px-6 py-2.5 rounded-xl bg-[#059669] text-white text-xs font-bold">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">Payment methods</h1>
        <p className="text-xs text-gray-500 mt-1 font-medium">
          Methods captured from your real order payments. New methods appear automatically after checkout.
        </p>
      </header>

      <section className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {[
          { label: 'Methods used', value: methods.length.toString() },
          { label: 'Paid orders', value: methods.reduce((sum, method) => sum + method.paidOrders, 0).toString() },
          { label: 'Pending payments', value: methods.reduce((sum, method) => sum + method.pendingPayments, 0).toString() },
        ].map((metric) => (
          <article key={metric.label} className="bg-white rounded-2xl border border-gray-100 p-4">
            <p className="text-[11px] font-bold text-gray-400">{metric.label}</p>
            <p className="mt-1 text-xl font-black text-gray-950">{metric.value}</p>
          </article>
        ))}
      </section>

      {ordersQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => <div key={n} className="h-28 rounded-3xl bg-white border border-gray-100 animate-pulse" />)}
        </div>
      ) : ordersQuery.isError ? (
        <div role="alert" className="bg-white rounded-3xl border border-rose-100 p-8 text-center text-sm text-rose-700">
          <p>{ordersQuery.error instanceof Error ? ordersQuery.error.message : 'Payment records could not be loaded.'}</p>
          <button type="button" onClick={() => ordersQuery.refetch()} className="mt-2 font-bold underline">Try again</button>
        </div>
      ) : methods.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 text-gray-500">
          <CreditCard className="w-6 h-6 mx-auto text-gray-300" aria-hidden="true" />
          <p className="font-bold text-sm text-gray-800 mt-3">No payment records yet.</p>
          <p className="text-xs text-gray-400 mt-1">Complete a checkout and the method will be listed here.</p>
          <Link href="/cart" className="inline-flex mt-4 px-5 py-2 rounded-xl bg-[#059669] text-white text-xs font-bold">
            Go to cart
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {methods.map((record) => {
            const Icon = methodIcon(record.method);
            return (
              <article key={record.method} className="bg-white rounded-3xl border border-gray-100 p-4 flex items-center gap-4 shadow-2xs">
                <span className="w-11 h-11 shrink-0 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-gray-950">{methodLabel(record.method)}</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {record.ordersCount} order{record.ordersCount === 1 ? '' : 's'} · last used{' '}
                    {new Date(record.lastUsedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                  {record.pendingPayments > 0 && (
                    <span className="inline-block mt-1 text-[10px] font-black rounded-full bg-amber-50 text-amber-700 px-2 py-0.5">
                      {record.pendingPayments} payment{record.pendingPayments === 1 ? '' : 's'} pending
                    </span>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-black text-gray-950">{formatCurrency(record.totalSpent)}</p>
                  <p className="text-[10px] text-gray-400">spent via this method</p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-gray-400">
        Card and UPI details are processed by Razorpay and are never stored on Bazaario servers — only the method record is kept with each order.
      </p>
    </div>
  );
}
