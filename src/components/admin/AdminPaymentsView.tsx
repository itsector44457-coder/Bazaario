'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Eye,
  IndianRupee,
  Loader2,
  RotateCcw,
  Search,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { useAdminPaymentDetail, useAdminPayments } from '@/lib/hooks/useAdmin';
import type { AdminPaymentListItem } from '@/lib/api/types';

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

function formatINR(value?: number | null): string {
  return value == null ? '—' : inr.format(value);
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function statusChip(status: string) {
  switch (status) {
    case 'paid':
      return { text: 'Paid', classes: 'bg-emerald-50 text-emerald-700 border border-emerald-200' };
    case 'failed':
      return { text: 'Failed', classes: 'bg-rose-50 text-rose-700 border border-rose-200' };
    case 'refunded':
      return { text: 'Refunded', classes: 'bg-violet-50 text-violet-700 border border-violet-200' };
    default:
      return { text: 'Pending', classes: 'bg-amber-50 text-amber-700 border border-amber-200' };
  }
}

const inputClasses =
  'rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

export default function AdminPaymentsView() {
  const [searchInput, setSearchInput] = useState('');
  const searchQuery = useDeferredValue(searchInput);
  const [source, setSource] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminPaymentListItem | null>(null);

  const params = useMemo(
    () => ({
      page,
      limit: 20,
      q: searchQuery.trim() || undefined,
      source: source || undefined,
      status: status || undefined,
      from: from || undefined,
      to: to || undefined,
    }),
    [page, searchQuery, source, status, from, to]
  );

  const { data, isLoading, isError, refetch } = useAdminPayments(params);
  const payments = data?.payments ?? [];
  const summary = data?.summary;
  const totalPages = data?.meta.totalPages ?? 1;

  const {
    data: detail,
    isLoading: detailLoading,
    isError: detailError,
  } = useAdminPaymentDetail(selected?.payment_id ?? selected?.razorpay_order_id ?? null);

  const headerPaymentId =
    detail?.razorpay?.id ?? detail?.local?.payment_id ?? selected?.payment_id ?? null;

  const hasFilters = Boolean(searchInput || source || status || from || to);
  const resetFilters = () => {
    setSearchInput('');
    setSource('');
    setStatus('');
    setFrom('');
    setTo('');
    setPage(1);
  };

  const summaryCards = [
    {
      label: 'Collected (paid)',
      value: formatINR(summary?.collected ?? 0),
      sub: `${summary?.paid_count ?? 0} successful payments`,
      icon: Wallet,
    },
    {
      label: 'Successful',
      value: String(summary?.paid_count ?? 0),
      sub: 'Payments captured',
      icon: CheckCircle2,
    },
    {
      label: 'Failed',
      value: String(summary?.failed_count ?? 0),
      sub: 'Attempts that did not go through',
      icon: XCircle,
    },
    {
      label: 'Refunded',
      value: String(summary?.refunded_count ?? 0),
      sub: 'Payments returned to shoppers',
      icon: RotateCcw,
    },
  ];

  const rzp = detail?.razorpay ?? null;
  const netReceived = rzp ? rzp.amount - rzp.fee - rzp.tax : null;

  return (
    <div className="space-y-5 p-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-black tracking-tight text-slate-900">Payments</h1>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            Razorpay se aayi hui saari payments — orders aur seller subscriptions ki full history.
            Row par click karke Razorpay ki live detail (fee, method, refund) dekhein.
          </p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-1.5 text-xl font-black tracking-tight text-slate-900">
                {card.value}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-400">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            placeholder="Search payment ID, order ID, customer name/email…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-9 pr-3 text-xs font-semibold text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />
        </div>
        <select
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setPage(1);
          }}
          className={inputClasses}
          aria-label="Source"
        >
          <option value="">All sources</option>
          <option value="order">Orders</option>
          <option value="subscription">Subscriptions</option>
        </select>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className={inputClasses}
          aria-label="Status"
        >
          <option value="">All statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
        <input
          type="date"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            setPage(1);
          }}
          className={inputClasses}
          aria-label="From date"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            setPage(1);
          }}
          className={inputClasses}
          aria-label="To date"
        />
        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="px-5 py-3">Payment ID</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Customer / Shop</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="px-5 py-3">
                      <div className="h-4 animate-pulse rounded bg-slate-100" />
                    </td>
                  </tr>
                ))
              ) : isError ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center">
                    <p className="text-sm font-bold text-slate-700">Payments load nahi hue.</p>
                    <button
                      type="button"
                      onClick={() => void refetch()}
                      className="mt-2 text-xs font-bold text-[#059669] hover:underline"
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <Wallet className="mx-auto h-8 w-8 text-slate-200" />
                    <p className="mt-3 text-sm font-bold text-slate-700">No payments found</p>
                    <p className="mt-1 text-xs font-medium text-slate-400">
                      {hasFilters
                        ? 'Filters change karke dekhein, ya reset karein.'
                        : 'Jab koi Razorpay payment hoga to yahan dikhega.'}
                    </p>
                  </td>
                </tr>
              ) : (
                payments.map((p, i) => {
                  const chip = statusChip(p.status);
                  const rowKey = `${p.payment_id ?? p.ref_id}-${p.source}-${i}`;
                  return (
                    <tr
                      key={rowKey}
                      className="cursor-pointer transition hover:bg-slate-50/70"
                      onClick={() => setSelected(p)}
                    >
                      <td className="px-5 py-3.5">
                        <p className="max-w-[180px] truncate font-mono text-xs font-bold text-slate-800" title={p.payment_id ?? '—'}>
                          {p.payment_id ?? '—'}
                        </p>
                        <p className="max-w-[180px] truncate font-mono text-[11px] text-slate-400" title={p.razorpay_order_id ?? ''}>
                          {p.razorpay_order_id ?? ''}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold text-slate-500">
                        {formatDateTime(p.created_at)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold capitalize text-slate-600">
                          {p.source === 'order' ? 'Order' : 'Subscription'}
                        </span>
                      </td>
                      <td className="max-w-[220px] px-4 py-3.5">
                        <p className="truncate text-[13px] font-bold text-slate-800">
                          {p.shop_name ?? p.customer_name ?? '—'}
                        </p>
                        <p className="truncate text-[11px] font-medium text-slate-400">
                          {p.customer_email ?? ''}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right text-[13px] font-black text-slate-900">
                        {formatINR(p.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${chip.classes}`}>
                          {chip.text}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <Eye className="h-4 w-4" />
                          Detail
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
          <span className="text-xs font-semibold text-slate-400">
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
            >
              ← Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        </div>
      </div>

      {/* Detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-[60] flex items-center justify-end bg-black/40 backdrop-blur-xs" onClick={() => setSelected(null)}>
          <div
            className="h-full w-full max-w-lg overflow-y-auto bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 flex items-start justify-between gap-3 border-b border-slate-100 bg-white px-6 py-5">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
                  <CreditCard className="h-5 w-5 text-emerald-600" />
                  Payment detail
                </h2>
                <p className="mt-1 truncate font-mono text-xs font-bold text-slate-500" title={headerPaymentId ?? ''}>
                  {headerPaymentId ?? 'Payment ID nahi hai abhi'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 px-6 py-5">
              {/* Local record */}
              <section>
                <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                  Bazaario record
                </h3>
                <dl className="mt-2.5 divide-y divide-slate-100 rounded-2xl border border-slate-200">
                  {[
                    { label: 'Source', value: selected.source === 'order' ? 'Order payment' : 'Seller subscription' },
                    { label: 'Reference ID', value: selected.ref_id },
                    { label: 'Razorpay Order ID', value: selected.razorpay_order_id ?? '—' },
                    { label: 'Customer', value: selected.customer_name ?? '—' },
                    ...(selected.shop_name ? [{ label: 'Shop', value: selected.shop_name }] : []),
                    { label: 'Email', value: selected.customer_email ?? '—' },
                    { label: 'Amount', value: formatINR(selected.amount) },
                    { label: 'Date', value: formatDateTime(selected.created_at) },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <dt className="text-xs font-medium text-slate-500">{row.label}</dt>
                      <dd className="max-w-[240px] truncate text-right text-xs font-bold text-slate-800">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                  <div className="flex items-center justify-between px-4 py-2.5">
                    <dt className="text-xs font-medium text-slate-500">Status</dt>
                    <dd>
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusChip(selected.status).classes}`}>
                        {statusChip(selected.status).text}
                      </span>
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Razorpay live detail */}
              <section>
                <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                  Razorpay live detail
                </h3>

                {!selected.payment_id && !selected.razorpay_order_id ? (
                  <p className="mt-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
                    Is payment ka Razorpay payment ID abhi nahi hai — matlab payment complete/client
                    side par finish nahi hua.
                  </p>
                ) : detailLoading ? (
                  <div className="mt-2.5 flex items-center justify-center gap-2 rounded-2xl border border-slate-200 py-8 text-xs font-bold text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Razorpay se detail la rahe hain…
                  </div>
                ) : detailError || !detail ? (
                  <p className="mt-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                    Razorpay detail load nahi ho payi. Upar wala Bazaario record sahi hai.
                  </p>
                ) : detail.razorpayError && !detail.razorpay ? (
                  <p className="mt-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
                    {detail.razorpayError}
                  </p>
                ) : detail.razorpay ? (
                  <>
                    <dl className="mt-2.5 divide-y divide-slate-100 rounded-2xl border border-slate-200">
                      {[
                        { label: 'Razorpay status', value: detail.razorpay.status || '—' },
                        {
                          label: 'Method',
                          value: detail.razorpay.instrumentLabel ?? detail.razorpay.method ?? '—',
                        },
                        { label: 'Payment amount', value: formatINR(detail.razorpay.amount) },
                        { label: 'Razorpay fee', value: formatINR(detail.razorpay.fee) },
                        { label: 'GST on fee', value: formatINR(detail.razorpay.tax) },
                        {
                          label: 'Net received (fee ke baad)',
                          value: netReceived != null ? formatINR(netReceived) : '—',
                          strong: true,
                        },
                        { label: 'Captured', value: detail.razorpay.captured ? 'Yes' : 'No' },
                        { label: 'Created at (Razorpay)', value: formatDateTime(detail.razorpay.createdAt) },
                        ...(detail.razorpay.email ? [{ label: 'Payer email', value: detail.razorpay.email }] : []),
                        ...(detail.razorpay.contact ? [{ label: 'Payer contact', value: detail.razorpay.contact }] : []),
                        ...(detail.razorpay.amountRefunded > 0
                          ? [
                              { label: 'Refund status', value: detail.razorpay.refundStatus ?? '—' },
                              { label: 'Total refunded', value: formatINR(detail.razorpay.amountRefunded) },
                            ]
                          : []),
                      ].map((row) => (
                        <div key={row.label} className="flex items-center justify-between gap-3 px-4 py-2.5">
                          <dt className="text-xs font-medium text-slate-500">{row.label}</dt>
                          <dd
                            className={`max-w-[240px] truncate text-right text-xs ${
                              'strong' in row && row.strong
                                ? 'font-black text-emerald-700'
                                : 'font-bold text-slate-800'
                            }`}
                          >
                            {row.value}
                          </dd>
                        </div>
                      ))}
                    </dl>

                    {detail.razorpay.errorDescription && (
                      <p className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                        Failure reason{detail.razorpay.errorCode ? ` (${detail.razorpay.errorCode})` : ''}:{' '}
                        {detail.razorpay.errorDescription}
                      </p>
                    )}

                    {detail.refunds.length > 0 && (
                      <div className="mt-4">
                        <p className="flex items-center gap-1.5 text-xs font-black text-slate-700">
                          <RotateCcw className="h-3.5 w-3.5 text-violet-600" />
                          Refunds ({detail.refunds.length})
                        </p>
                        <ul className="mt-2 space-y-2">
                          {detail.refunds.map((refund) => (
                            <li
                              key={refund.id}
                              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-mono text-[11px] font-bold text-slate-600">
                                  {refund.id}
                                </p>
                                <p className="text-[11px] font-medium capitalize text-slate-400">
                                  {refund.status}
                                  {refund.createdAt ? ` · ${formatDateTime(refund.createdAt)}` : ''}
                                </p>
                                {refund.reason && (
                                  <p className="truncate text-[11px] font-medium text-slate-400">
                                    {refund.reason}
                                  </p>
                                )}
                              </div>
                              <span className="shrink-0 text-xs font-black text-violet-700">
                                −{formatINR(refund.amount)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <p className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                      <IndianRupee className="h-3.5 w-3.5" />
                      Ye detail abhi Razorpay API se live li gayi hai (10 min cache).
                    </p>
                  </>
                ) : null}
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
