'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Package,
  Plus,
  ShoppingBag,
  Store,
  TriangleAlert,
  Wallet,
} from 'lucide-react';
import { useSellerDashboard, useSellerEarnings, useSellerOrders } from '@/lib/hooks/useSeller';

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

function formatINR(value?: number | null): string {
  return value == null ? '—' : inr.format(value);
}

function shortId(id: string): string {
  return `#${id.slice(0, 8).toUpperCase()}`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

const STATUS_META: Record<string, { label: string; classes: string }> = {
  placed: { label: 'New', classes: 'bg-amber-50 text-amber-700 ring-amber-200' },
  confirmed: { label: 'Confirmed', classes: 'bg-sky-50 text-sky-700 ring-sky-200' },
  packed: { label: 'Packed', classes: 'bg-sky-50 text-sky-700 ring-sky-200' },
  shipped: { label: 'Shipped', classes: 'bg-violet-50 text-violet-700 ring-violet-200' },
  out_for_delivery: { label: 'Out for delivery', classes: 'bg-violet-50 text-violet-700 ring-violet-200' },
  delivered: { label: 'Delivered', classes: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  cancelled: { label: 'Cancelled', classes: 'bg-red-50 text-red-600 ring-red-200' },
};

const DONUT_SEGMENTS = [
  { key: 'delivered', label: 'Delivered', color: '#10b981' },
  { key: 'in_progress', label: 'In progress', color: '#0ea5e9' },
  { key: 'pending', label: 'To action', color: '#f59e0b' },
  { key: 'cancelled', label: 'Cancelled', color: '#ef4444' },
] as const;

function OrderDonut({ counts }: { counts?: Record<string, number> }) {
  const total = DONUT_SEGMENTS.reduce((sum, seg) => sum + (counts?.[seg.key] ?? 0), 0);
  const C = 2 * Math.PI * 34;
  const segments = DONUT_SEGMENTS.map((seg) => {
    const value = counts?.[seg.key] ?? 0;
    return { ...seg, value, len: total ? (value / total) * C : 0, offset: 0 };
  });
  let offset = 0;
  for (const seg of segments) {
    seg.offset = offset;
    offset += seg.len;
  }

  return (
    <div className="flex items-center gap-5">
      <div className="relative h-[104px] w-[104px] shrink-0">
        <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
          <circle cx="42" cy="42" r="34" fill="none" stroke="#eef0f3" strokeWidth="11" />
          {segments.map((seg) =>
            seg.value > 0 && total ? (
              <circle
                key={seg.key}
                cx="42"
                cy="42"
                r="34"
                fill="none"
                stroke={seg.color}
                strokeWidth="11"
                strokeDasharray={`${Math.max(seg.len - 1.5, 0)} ${C - seg.len + 1.5}`}
                strokeDashoffset={-seg.offset}
                strokeLinecap="butt"
              />
            ) : null
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-extrabold leading-none text-gray-900">{total}</span>
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-gray-400">
            Orders
          </span>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-2">
        {DONUT_SEGMENTS.map((seg) => {
          const value = counts?.[seg.key] ?? 0;
          const pct = total ? Math.round((value / total) * 100) : 0;
          return (
            <li key={seg.key} className="flex items-center gap-2 text-[13px]">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: seg.color }} />
              <span className="flex-1 truncate font-medium text-gray-600">{seg.label}</span>
              <span className="font-bold text-gray-900">{value}</span>
              <span className="w-9 text-right font-medium text-gray-400">{pct}%</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function SellerDashboardView() {
  const { data: dashboard, isLoading } = useSellerDashboard();
  const { data: earnings } = useSellerEarnings();
  const { data: recentData } = useSellerOrders({ limit: 8 });

  const recentOrders = recentData?.orders ?? [];
  const monthly = (earnings?.monthly ?? []).slice(-6);
  const maxRevenue = Math.max(1, ...monthly.map((m) => m.revenue));
  const lowStock = dashboard?.low_stock_products ?? [];
  const commissionRate = earnings?.commission_rate;
  const commissionLabel =
    commissionRate == null
      ? null
      : `${commissionRate <= 1 ? Math.round(commissionRate * 100) : commissionRate}% commission`;

  const kpis = [
    {
      label: 'Total revenue',
      value: formatINR(dashboard?.total_revenue),
      sub: earnings ? `Net earnings ${formatINR(earnings.summary.net_earnings)}` : undefined,
      icon: IndianRupee,
    },
    {
      label: 'Total orders',
      value: dashboard ? String(dashboard.total_orders) : '—',
      sub: dashboard?.pending_orders
        ? `${dashboard.pending_orders} awaiting action`
        : 'All caught up',
      icon: ShoppingBag,
    },
    {
      label: 'Active products',
      value:
        dashboard?.active_products != null
          ? `${dashboard.active_products}${dashboard.total_products != null ? ` / ${dashboard.total_products}` : ''}`
          : '—',
      sub:
        dashboard?.low_stock_count != null && dashboard.low_stock_count > 0
          ? `${dashboard.low_stock_count} low on stock`
          : 'Stock healthy',
      icon: Package,
    },
    {
      label: 'Available for payout',
      value: formatINR(earnings?.summary.settled_earnings),
      sub: commissionLabel ?? 'Settled earnings, ready to withdraw',
      icon: Wallet,
    },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="h-9 w-64 animate-pulse rounded-lg bg-gray-200" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-gray-200" />
          ))}
        </div>
        <div className="grid gap-4 xl:grid-cols-3">
          <div className="h-72 animate-pulse rounded-2xl bg-gray-200 xl:col-span-2" />
          <div className="h-72 animate-pulse rounded-2xl bg-gray-200" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-gray-900">
            {dashboard?.shop?.name ? `Namaste, ${dashboard.shop.name}` : 'Your shop at a glance'}
          </h2>
          <p className="mt-1 text-sm font-medium text-gray-500">
            {new Date().toLocaleDateString('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {dashboard?.shop?.id && (
            <Link
              href={`/shop/${dashboard.shop.id}`}
              className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
            >
              <Store className="h-4 w-4" />
              View storefront
            </Link>
          )}
          <Link
            href="/seller/add-product"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Add product
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    {kpi.label}
                  </p>
                  <p className="mt-1.5 truncate text-[26px] font-extrabold leading-none tracking-tight text-gray-900">
                    {kpi.value}
                  </p>
                  {kpi.sub && (
                    <p className="mt-2 truncate text-[13px] font-medium text-gray-500">{kpi.sub}</p>
                  )}
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Icon className="h-5 w-5" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Chart + donut */}
      <div className="grid gap-4 xl:grid-cols-3">
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] xl:col-span-2 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-bold text-gray-900">Revenue</h3>
              <p className="text-[13px] font-medium text-gray-400">Last 6 months</p>
            </div>
            {monthly.length > 0 && (
              <p className="text-sm font-bold text-gray-900">
                {formatINR(monthly.reduce((sum, m) => sum + m.revenue, 0))}
                <span className="ml-1 text-xs font-semibold text-gray-400">total</span>
              </p>
            )}
          </div>

          {monthly.length === 0 ? (
            <div className="flex h-52 flex-col items-center justify-center text-center">
              <ShoppingBag className="h-8 w-8 text-gray-200" />
              <p className="mt-3 text-sm font-semibold text-gray-700">No sales yet</p>
              <p className="mt-1 max-w-xs text-[13px] font-medium text-gray-400">
                Your monthly revenue will appear here once customers start ordering.
              </p>
            </div>
          ) : (
            <div className="mt-6 flex h-52 items-end gap-3 sm:gap-5">
              {monthly.map((m) => (
                <div key={m.month} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <span className="truncate text-[11px] font-bold text-gray-600">
                    {formatINR(m.revenue)}
                  </span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className="w-full rounded-t-lg bg-emerald-500 transition-all hover:bg-emerald-600"
                      style={{ height: `${Math.max((m.revenue / maxRevenue) * 100, m.revenue > 0 ? 4 : 0)}%` }}
                      title={`${m.month}: ${formatINR(m.revenue)}`}
                    />
                  </div>
                  <span className="truncate text-[11px] font-semibold text-gray-400">
                    {new Date(`${m.month}-01`).toLocaleDateString('en-IN', { month: 'short' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-6">
          <h3 className="text-[15px] font-bold text-gray-900">Orders by status</h3>
          <p className="mb-5 text-[13px] font-medium text-gray-400">Across all orders</p>
          <OrderDonut counts={dashboard?.status_counts} />
          <Link
            href="/seller/orders"
            className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-bold text-emerald-700 transition hover:text-emerald-800"
          >
            <ClipboardList className="h-4 w-4" />
            Manage orders
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      </div>

      {/* Recent orders + low stock */}
      <div className="grid gap-4 xl:grid-cols-3">
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] xl:col-span-2">
          <div className="flex items-center justify-between px-5 py-4 sm:px-6">
            <h3 className="text-[15px] font-bold text-gray-900">Recent orders</h3>
            <Link
              href="/seller/orders"
              className="inline-flex items-center gap-1 text-[13px] font-bold text-emerald-700 transition hover:text-emerald-800"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="flex flex-col items-center px-6 pb-10 pt-2 text-center">
              <ShoppingBag className="h-8 w-8 text-gray-200" />
              <p className="mt-3 text-sm font-semibold text-gray-700">No orders yet</p>
              <p className="mt-1 max-w-xs text-[13px] font-medium text-gray-400">
                New orders from your storefront will show up here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-y border-gray-100 bg-gray-50/70 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    <th className="px-6 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {recentOrders.map((order) => {
                    const meta = STATUS_META[order.status] ?? {
                      label: order.status,
                      classes: 'bg-gray-50 text-gray-600 ring-gray-200',
                    };
                    return (
                      <tr key={order.id} className="transition hover:bg-gray-50/60">
                        <td className="px-6 py-3.5 font-bold text-gray-900">{shortId(order.id)}</td>
                        <td className="px-4 py-3.5 font-medium text-gray-700">
                          {order.shopper_name ?? 'Customer'}
                        </td>
                        <td className="px-4 py-3.5 font-medium text-gray-500">
                          {order.item_count ?? order.items?.length ?? '—'}
                        </td>
                        <td className="px-4 py-3.5 font-bold text-gray-900">{formatINR(order.total)}</td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${meta.classes}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right font-medium text-gray-500">
                          {formatDate(order.created_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-bold text-gray-900">Low stock alerts</h3>
            <Link
              href="/seller/products"
              className="inline-flex items-center gap-1 text-[13px] font-bold text-emerald-700 transition hover:text-emerald-800"
            >
              Products
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="mb-4 mt-0.5 text-[13px] font-medium text-gray-400">
            Running out soon — restock before customers miss out.
          </p>

          {lowStock.length === 0 ? (
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3.5">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <p className="text-[13px] font-semibold text-emerald-800">
                Everything is well stocked right now.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {lowStock.map((product) => (
                <li key={product.id} className="flex items-center gap-3">
                  {product.image ? (
                    <Image
                      src={product.image}
                      alt=""
                      width={44}
                      height={44}
                      className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-gray-100"
                    />
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-gray-300 ring-1 ring-gray-100">
                      <Package className="h-5 w-5" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-gray-900">{product.name}</p>
                    <p className="flex items-center gap-1 text-xs font-semibold text-amber-600">
                      <TriangleAlert className="h-3.5 w-3.5" />
                      Only {product.stock_count} left
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
