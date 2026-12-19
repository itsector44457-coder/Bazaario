'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Banknote,
  Clock,
  IndianRupee,
  Package,
  Percent,
  ShieldAlert,
  Store,
  Users,
} from 'lucide-react';
import {
  useAdminDashboard,
  useAdminPayouts,
  useAdminShops,
  useProcessAdminPayouts,
} from '@/lib/hooks/useAdmin';
import type { AdminPayout } from '@/lib/api/types';

interface AdminDashboardViewProps {
  className?: string;
}

const formatCurrency = (value: number) =>
  `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const DONUT_COLORS = ['#059669', '#2563eb', '#f59e0b', '#7c3aed', '#f43f5e', '#64748b'];

export default function AdminDashboardView({ className = '' }: AdminDashboardViewProps) {
  const dashboard = useAdminDashboard();
  const pendingShops = useAdminShops({ status: 'pending', page: 1, limit: 5 });
  const payoutQueue = useAdminPayouts({ status: 'pending', page: 1, limit: 6 });
  const processPayouts = useProcessAdminPayouts();
  const data = dashboard.data;
  const monthly = data?.monthly_chart ?? [];
  const maxGmv = Math.max(1, ...monthly.map((m) => Number(m.gmv || 0)));
  const categories = data?.category_distribution ?? [];
  const categoryTotal = categories.reduce((sum, c) => sum + Number(c.value || 0), 0);

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  if (dashboard.isLoading) {
    return (
      <div className={`space-y-6 ${className}`} aria-label="Loading dashboard">
        <div className="h-12 w-72 animate-pulse rounded-xl bg-slate-200/70" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, item) => (
            <div key={item} className="h-32 animate-pulse rounded-2xl border border-slate-200/70 bg-white" />
          ))}
        </div>
      </div>
    );
  }

  if (dashboard.isError || !data) {
    return (
      <div
        className={`rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 ${className}`}
        role="alert"
      >
        <p>{dashboard.error instanceof Error ? dashboard.error.message : 'Dashboard data could not be loaded.'}</p>
        <button type="button" onClick={() => dashboard.refetch()} className="mt-2 font-bold underline">
          Try again
        </button>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Active shops',
      value: data.active_shops.toLocaleString('en-IN'),
      caption: 'Approved & live',
      icon: Store,
      tone: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Pending approvals',
      value: data.pending_shops.toLocaleString('en-IN'),
      caption: 'Awaiting KYC review',
      icon: Clock,
      tone: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Flagged products',
      value: data.flagged_products.toLocaleString('en-IN'),
      caption: 'Moderation queue',
      icon: ShieldAlert,
      tone: 'bg-rose-50 text-rose-600',
    },
    {
      label: 'Total shoppers',
      value: data.total_shoppers.toLocaleString('en-IN'),
      caption: 'Registered accounts',
      icon: Users,
      tone: 'bg-slate-100 text-slate-600',
    },
    {
      label: 'Total GMV',
      value: formatCurrency(data.total_gmv),
      caption: 'Gross order volume',
      icon: IndianRupee,
      tone: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Commission earned',
      value: formatCurrency(data.total_commission),
      caption: 'Platform revenue',
      icon: Percent,
      tone: 'bg-violet-50 text-violet-600',
    },
    {
      label: 'Total orders',
      value: data.total_orders.toLocaleString('en-IN'),
      caption: 'All-time recorded',
      icon: Package,
      tone: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Pending payouts',
      value: formatCurrency(data.pending_payouts_amount ?? 0),
      caption: `${data.pending_payouts ?? 0} in settlement queue`,
      icon: Banknote,
      tone: 'bg-amber-50 text-amber-600',
    },
  ];

  // Build conic-gradient string for category distribution donut
  let runningPct = 0;
  const donutGradient =
    categoryTotal === 0
      ? '#e2e8f0'
      : `conic-gradient(${categories
          .map((cat, idx) => {
            const pct = (Number(cat.value || 0) / categoryTotal) * 100;
            const start = runningPct;
            runningPct += pct;
            return `${DONUT_COLORS[idx % DONUT_COLORS.length]} ${start}% ${runningPct}%`;
          })
          .join(', ')})`;

  const pendingShopRows = pendingShops.data?.shops ?? [];
  const pendingPayoutRows: AdminPayout[] = payoutQueue.data?.payouts ?? [];

  return (
    <div className={`w-full space-y-6 ${className}`}>
      {/* Header Row */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">
            Bazaario Marketplace
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Live marketplace snapshot for {todayLabel}. Updates automatically.
          </p>
        </div>

        <Link
          href="/admin/approvals"
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#059669] px-4 py-2.5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#047857] sm:self-auto"
        >
          <Store className="h-4 w-4 stroke-[2.2]" />
          <span>Review approvals</span>
        </Link>
      </header>

      {/* 8 KPI Cards (4×2 matching reference screenshot) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Marketplace metrics">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.label}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/75 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-slate-300/80"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-[13px] font-medium text-slate-500">{card.label}</p>
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.tone}`}>
                  <Icon className="h-[18px] w-[18px] stroke-[2]" aria-hidden="true" />
                </div>
              </div>
              <div className="mt-3">
                <p className="text-2xl font-bold tracking-tight text-slate-900">{card.value}</p>
                <p className="mt-1 text-[11.5px] text-slate-400">{card.caption}</p>
              </div>
            </article>
          );
        })}
      </section>

      {/* Analytics Row: Monthly GMV + Category Donut */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <article className="rounded-2xl border border-slate-200/75 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-8">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-bold text-slate-900">Marketplace GMV, recent months</h2>
              <p className="mt-0.5 text-xs text-slate-500">Recorded non-cancelled orders grouped by month</p>
            </div>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:underline"
            >
              Orders <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {monthly.length === 0 ? (
            <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
              Monthly GMV chart will populate once orders are recorded.
            </div>
          ) : (
            <div className="flex h-56 items-end gap-3 overflow-x-auto border-b border-slate-100 pb-2">
              {monthly.map((month) => {
                const gmv = Number(month.gmv || 0);
                const height = Math.max(8, (gmv / maxGmv) * 100);
                const label = month.month.length > 7 ? month.month.slice(0, 7) : month.month;
                return (
                  <div
                    key={month.month}
                    className="flex h-full min-w-12 flex-1 flex-col items-center justify-end gap-2"
                  >
                    <span className="max-w-full truncate text-[10px] font-semibold text-slate-500">
                      {formatCurrency(gmv)}
                    </span>
                    <div
                      className="w-full max-w-14 rounded-t-xl bg-[#059669] transition-all hover:bg-[#047857]"
                      style={{ height: `${height}%` }}
                      title={`${label}: ${formatCurrency(gmv)}`}
                    />
                    <span className="text-[11px] font-medium text-slate-500">{label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </article>

        <article className="flex flex-col justify-between rounded-2xl border border-slate-200/75 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-4">
          <div>
            <h2 className="text-[15px] font-bold text-slate-900">Catalog at a glance</h2>
            <p className="mt-0.5 text-xs text-slate-500">Active products by category</p>
          </div>

          <div className="my-5 flex items-center justify-center">
            <div
              className="relative flex h-36 w-36 items-center justify-center rounded-full"
              style={{ background: donutGradient }}
            >
              <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white text-center">
                <span className="text-xl font-bold text-slate-900">{categoryTotal}</span>
                <span className="text-[10px] font-medium text-slate-400">Products</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {categories.length === 0 ? (
              <p className="col-span-2 text-center text-slate-400">No active products yet.</p>
            ) : (
              categories.map((cat, idx) => (
                <div key={cat.name} className="flex items-center gap-2 text-slate-600 truncate">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                  />
                  <span className="truncate">
                    {cat.name} ({cat.value})
                  </span>
                </div>
              ))
            )}
          </div>
        </article>
      </section>

      {/* Bottom 2-column queues */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Pending Shop Approvals */}
        <article className="rounded-2xl border border-slate-200/75 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-bold text-slate-900">Pending shop approvals</h2>
              <p className="text-xs text-slate-500">New applications awaiting verification</p>
            </div>
            <Link
              href="/admin/approvals"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {pendingShopRows.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No shops waiting for approval.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingShopRows.map((shop) => (
                <div key={shop.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">{shop.name}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {[shop.owner_name, shop.city].filter(Boolean).join(' · ') || 'Details submitted'}
                    </p>
                  </div>
                  <Link
                    href="/admin/approvals"
                    className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}
        </article>

        {/* Pending Payouts */}
        <article className="rounded-2xl border border-slate-200/75 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-bold text-slate-900">Pending payouts</h2>
              <p className="text-xs text-slate-500">Queued seller settlements</p>
            </div>
            <button
              type="button"
              disabled={processPayouts.isPending || pendingPayoutRows.length === 0}
              onClick={() => processPayouts.mutate()}
              className="rounded-xl bg-[#059669] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#047857] disabled:opacity-50 cursor-pointer"
            >
              {processPayouts.isPending ? 'Processing…' : 'Process all'}
            </button>
          </div>

          {pendingPayoutRows.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No payouts waiting in queue.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingPayoutRows.map((payout) => (
                <div key={payout.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">{payout.shop_name}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {new Date(payout.created_at).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-[#059669]">
                    {formatCurrency(Number(payout.net))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
