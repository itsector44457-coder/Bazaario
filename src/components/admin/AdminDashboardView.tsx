'use client';

import Link from 'next/link';
import { AlertCircle, ArrowUpRight, Package, Store, Users } from 'lucide-react';
import { useAdminDashboard, useAdminShops } from '@/lib/hooks/useAdmin';

interface AdminDashboardViewProps {
  className?: string;
}

const formatCurrency = (value: number) =>
  `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function AdminDashboardView({ className = '' }: AdminDashboardViewProps) {
  const dashboard = useAdminDashboard();
  const pending = useAdminShops({ status: 'pending', page: 1, limit: 5 });
  const data = dashboard.data;
  const monthly = data?.monthly_chart ?? [];
  const maxGmv = Math.max(1, ...monthly.map((month) => Number(month.gmv)));
  const categoryTotal = (data?.category_distribution ?? []).reduce(
    (total, category) => total + Number(category.value),
    0
  );

  if (dashboard.isLoading) {
    return <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${className}`} aria-label="Loading dashboard">
      {[1, 2, 3, 4, 5, 6].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-gray-100" />)}
    </div>;
  }

  if (dashboard.isError || !data) {
    return (
      <div className={`rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 ${className}`} role="alert">
        <p>{dashboard.error instanceof Error ? dashboard.error.message : 'Dashboard data could not be loaded.'}</p>
        <button type="button" onClick={() => dashboard.refetch()} className="mt-2 font-bold underline">Try again</button>
      </div>
    );
  }

  const metrics = [
    { label: 'Total marketplace GMV', value: formatCurrency(data.total_gmv), icon: ArrowUpRight },
    { label: 'Total commission', value: formatCurrency(data.total_commission), icon: ArrowUpRight },
    { label: 'Active shops', value: data.active_shops.toLocaleString('en-IN'), icon: Store },
    { label: 'Pending shop approvals', value: data.pending_shops.toLocaleString('en-IN'), icon: AlertCircle },
    { label: 'Shoppers', value: data.total_shoppers.toLocaleString('en-IN'), icon: Users },
    { label: 'Orders', value: data.total_orders.toLocaleString('en-IN'), icon: Package },
    { label: 'Flagged products', value: data.flagged_products.toLocaleString('en-IN'), icon: AlertCircle },
  ];

  return (
    <div className={`w-full space-y-6 ${className}`}>
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl sm:text-3xl font-black text-gray-950 tracking-tight">Platform overview</h1>
        <p className="text-sm text-gray-500 font-medium">Live totals and recent marketplace activity.</p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Marketplace metrics">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <article key={metric.label} className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-bold text-gray-500">{metric.label}</p>
                <Icon className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-black text-gray-950">{metric.value}</p>
            </article>
          );
        })}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <article className="lg:col-span-2 rounded-2xl border border-gray-200/80 bg-white p-5">
          <div className="mb-5">
            <h2 className="text-sm font-black text-gray-900">Monthly GMV</h2>
            <p className="text-xs text-gray-500">Recorded orders grouped by month</p>
          </div>
          {monthly.length ? (
            <div className="flex h-56 items-end gap-2 overflow-x-auto border-b border-gray-100 pb-2">
              {monthly.map((month) => {
                const gmv = Number(month.gmv);
                const height = Math.max(4, (gmv / maxGmv) * 100);
                return (
                  <div key={month.month} className="flex h-full min-w-10 flex-1 flex-col items-center justify-end gap-2">
                    <span className="max-w-full truncate text-[10px] font-semibold text-gray-500">{formatCurrency(gmv)}</span>
                    <div className="w-full rounded-t-md bg-emerald-600" style={{ height: `${height}%` }} title={`${month.month}: ${formatCurrency(gmv)}`} />
                    <span className="text-[10px] font-semibold text-gray-500">{month.month}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-gray-500">No monthly order data available yet.</p>
          )}
        </article>

        <article className="rounded-2xl border border-gray-200/80 bg-white p-5">
          <h2 className="text-sm font-black text-gray-900">Product categories</h2>
          <p className="mb-4 text-xs text-gray-500">Active product distribution</p>
          <div className="space-y-4">
            {data.category_distribution.map((category) => {
              const value = Number(category.value);
              const percentage = categoryTotal ? Math.round((value / categoryTotal) * 100) : 0;
              return (
                <div key={category.name}>
                  <div className="mb-1 flex justify-between gap-2 text-xs">
                    <span className="font-semibold text-gray-700">{category.name}</span>
                    <span className="text-gray-500">{value.toLocaleString('en-IN')} · {percentage}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-emerald-600" style={{ width: `${percentage}%` }} />
                  </div>
                </div>
              );
            })}
            {!data.category_distribution.length && <p className="text-sm text-gray-500">No product category data available.</p>}
          </div>
        </article>
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <article className="rounded-2xl border border-gray-200/80 bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-black text-gray-900">Top shops</h2>
              <p className="text-xs text-gray-500">Ranked by recorded order revenue</p>
            </div>
            <Link href="/admin/shops" className="text-xs font-bold text-emerald-700 hover:underline">View shops</Link>
          </div>
          {data.top_shops.length ? (
            <div className="divide-y divide-gray-100">
              {data.top_shops.map((shop) => (
                <div key={shop.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-gray-900">{shop.name}</p>
                    <p className="text-xs text-gray-500">{[shop.category_name, shop.city].filter(Boolean).join(' · ') || 'Shop details not provided'}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-black text-gray-900">{formatCurrency(Number(shop.revenue))}</p>
                    <p className="text-[11px] text-gray-500">{shop.orders_count} orders · {Number(shop.rating).toFixed(1)} rating</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-gray-500">No shop revenue data available yet.</p>
          )}
        </article>

        <article className="rounded-2xl border border-gray-200/80 bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-black text-gray-900">Pending shop approvals</h2>
              <p className="text-xs text-gray-500">{data.pending_shops} waiting for review</p>
            </div>
            <Link href="/admin/shop-approvals" className="text-xs font-bold text-emerald-700 hover:underline">Review all</Link>
          </div>
          {pending.isLoading ? (
            <p className="py-8 text-center text-sm text-gray-500">Loading pending shops…</p>
          ) : pending.isError ? (
            <div className="py-4 text-sm text-rose-700" role="alert">
              <p>{pending.error instanceof Error ? pending.error.message : 'Pending shops could not be loaded.'}</p>
              <button type="button" onClick={() => pending.refetch()} className="mt-1 font-bold underline">Try again</button>
            </div>
          ) : pending.data?.shops.length ? (
            <div className="divide-y divide-gray-100">
              {pending.data.shops.map((shop) => (
                <div key={shop.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-gray-900">{shop.name}</p>
                    <p className="truncate text-xs text-gray-500">
                      {[shop.category_name, shop.city, shop.owner_name].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-gray-500">{new Date(shop.created_at).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-gray-500">No shops are waiting for approval.</p>
          )}
        </article>
      </section>
    </div>
  );
}
