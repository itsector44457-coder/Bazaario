'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Clock,
  IndianRupee,
  Package,
  Percent,
  Plus,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useSellerDashboard, useSellerEarnings, useSellerOrders } from '@/lib/hooks/useSeller';

const formatCurrency = (val: number) =>
  `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function SellerDashboardView() {
  const dashboard = useSellerDashboard();
  const earnings = useSellerEarnings();
  const ordersQuery = useSellerOrders({ limit: 8 });

  const data = dashboard.data;
  const shop = data?.shop;
  const monthly = [...(earnings.data?.monthly ?? [])].reverse();
  const maxRevenue = Math.max(1, ...monthly.map((m) => Number(m.revenue || 0)));
  const orders = ordersQuery.data?.orders ?? [];

  const statusCounts = {
    pending: orders.filter((o) => o.status === 'placed' || o.status === 'confirmed').length,
    packing: orders.filter((o) => o.status === 'packed' || o.status === 'shipped' || o.status === 'out_for_delivery').length,
    delivered: orders.filter((o) => o.status === 'delivered').length,
    cancelled: orders.filter((o) => o.status === 'cancelled').length,
  };
  const totalRing = Math.max(1, orders.length);
  const deliveredPct = (statusCounts.delivered / totalRing) * 100;
  const activePct = ((statusCounts.pending + statusCounts.packing) / totalRing) * 100;
  const cancelledPct = (statusCounts.cancelled / totalRing) * 100;

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  if (dashboard.isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-12 w-72 animate-pulse rounded-xl bg-slate-200/70" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl border border-slate-200/70 bg-white" />
          ))}
        </div>
      </div>
    );
  }

  if (dashboard.isError || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        <p>{dashboard.error instanceof Error ? dashboard.error.message : 'Unable to load seller dashboard.'}</p>
        <button type="button" onClick={() => dashboard.refetch()} className="mt-2 font-bold underline">
          Try again
        </button>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Active products',
      value: (data.active_products ?? 0).toLocaleString('en-IN'),
      caption: `of ${data.total_products ?? 0} total listed`,
      icon: Boxes,
      tone: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Pending orders',
      value: (data.pending_orders ?? 0).toLocaleString('en-IN'),
      caption: 'Awaiting confirmation',
      icon: Clock,
      tone: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Low stock alerts',
      value: (data.low_stock_count ?? 0).toLocaleString('en-IN'),
      caption: '3 or fewer units left',
      icon: AlertTriangle,
      tone: 'bg-rose-50 text-rose-600',
    },
    {
      label: 'Total orders',
      value: (data.total_orders ?? 0).toLocaleString('en-IN'),
      caption: 'All-time shop orders',
      icon: Package,
      tone: 'bg-slate-100 text-slate-600',
    },
    {
      label: 'Total revenue',
      value: formatCurrency(data.total_revenue),
      caption: 'Paid order volume',
      icon: IndianRupee,
      tone: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Net earnings',
      value: formatCurrency(earnings.data?.summary?.net_earnings ?? 0),
      caption: 'After commission',
      icon: Wallet,
      tone: 'bg-violet-50 text-violet-600',
    },
    {
      label: 'Commission rate',
      value: `${Number(shop?.commission_rate ?? 0)}%`,
      caption: 'Platform fee per order',
      icon: Percent,
      tone: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Shop status',
      value: (shop?.status ?? 'pending').replace(/_/g, ' '),
      caption: shop?.status === 'approved' ? 'Visible to shoppers' : 'Under review',
      icon: ShieldCheck,
      tone: 'bg-indigo-50 text-indigo-600',
      capitalize: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">
            {shop?.name || 'Seller dashboard'}
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Live shop overview for {todayLabel}. Updates automatically.
          </p>
        </div>

        <Link
          href="/seller/add-product"
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#059669] px-4 py-2.5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#047857] sm:self-auto"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Add product</span>
        </Link>
      </div>

      {/* 8 KPI Cards Grid (4×2 matching screenshot) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
                  <Icon className="h-[18px] w-[18px] stroke-[2]" />
                </div>
              </div>
              <div className="mt-3">
                <p
                  className={`text-2xl font-bold tracking-tight text-slate-900 ${
                    card.capitalize ? 'capitalize' : ''
                  }`}
                >
                  {card.value}
                </p>
                <p className="mt-1 text-[11.5px] text-slate-400">{card.caption}</p>
              </div>
            </article>
          );
        })}
      </section>

      {/* Analytics Row: Monthly Earnings Chart + Orders at a Glance */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <article className="rounded-2xl border border-slate-200/75 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:col-span-8">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-bold text-slate-900">Revenue, recent months</h2>
              <p className="mt-0.5 text-xs text-slate-500">Gross sales across non-cancelled orders</p>
            </div>
            <Link
              href="/seller/earnings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:underline"
            >
              Earnings <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {monthly.length === 0 ? (
            <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
              Revenue trends appear once orders start coming in.
            </div>
          ) : (
            <div className="flex h-56 items-end gap-3 border-b border-slate-100 pb-2">
              {monthly.map((m) => {
                const rev = Number(m.revenue || 0);
                const height = Math.max(8, (rev / maxRevenue) * 100);
                const label = new Date(m.month).toLocaleDateString('en-IN', { month: 'short' });
                return (
                  <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <span className="text-[10px] font-semibold text-slate-500">
                      {formatCurrency(rev)}
                    </span>
                    <div
                      className="w-full max-w-14 rounded-t-xl bg-[#059669] transition-all hover:bg-[#047857]"
                      style={{ height: `${height}%` }}
                      title={`${label}: ${formatCurrency(rev)}`}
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
            <h2 className="text-[15px] font-bold text-slate-900">Orders at a glance</h2>
            <p className="mt-0.5 text-xs text-slate-500">Recent order statuses</p>
          </div>

          <div className="my-5 flex items-center justify-center">
            <div
              className="relative flex h-36 w-36 items-center justify-center rounded-full"
              style={{
                background:
                  orders.length === 0
                    ? '#e2e8f0'
                    : `conic-gradient(#059669 0% ${deliveredPct}%, #f59e0b ${deliveredPct}% ${deliveredPct + activePct}%, #f43f5e ${deliveredPct + activePct}% ${deliveredPct + activePct + cancelledPct}%, #e2e8f0 ${deliveredPct + activePct + cancelledPct}% 100%)`,
              }}
            >
              <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white text-center">
                <span className="text-xl font-bold text-slate-900">{orders.length}</span>
                <span className="text-[10px] font-medium text-slate-400">Recent</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
              <span>Delivered ({statusCounts.delivered})</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              <span>In progress ({statusCounts.pending + statusCounts.packing})</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              <span>Cancelled ({statusCounts.cancelled})</span>
            </div>
          </div>
        </article>
      </section>

      {/* Recent Orders Table */}
      <section className="rounded-2xl border border-slate-200/75 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-bold text-slate-900">Recent orders</h2>
            <p className="text-xs text-slate-500">Latest customer orders for your shop</p>
          </div>
          <Link
            href="/seller/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:underline"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {orders.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">No orders received yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-2.5 pr-4">Order</th>
                  <th className="py-2.5 px-4">Customer</th>
                  <th className="py-2.5 px-4">Amount</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 pl-4 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.slice(0, 6).map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-bold text-slate-900">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {order.shopper_name || 'Customer'}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {formatCurrency(Number(order.total))}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-slate-700">
                        {order.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 pl-4 text-right text-slate-500">
                      {new Date(order.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
