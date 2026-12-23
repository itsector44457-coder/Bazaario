'use client';

import { useState } from 'react';
import { Download, Search } from 'lucide-react';
import AdminSidebar from './AdminSidebar';
import AdminHeaderNav from './AdminHeaderNav';
import { useAdminOrders, useUpdateAdminOrderStatus } from '@/lib/hooks/useAdmin';
import type { Order } from '@/lib/api/types';

type OrderTab = 'all' | 'live' | 'delivered' | 'cancelled';

const TABS: { id: OrderTab; label: string; status?: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'live', label: 'Live', status: 'live' },
  { id: 'delivered', label: 'Delivered', status: 'delivered' },
  { id: 'cancelled', label: 'Cancelled', status: 'cancelled' },
];

function exportOrders(orders: Order[]) {
  const rows = [
    ['Order ID', 'Shopper', 'Phone', 'Items', 'Amount', 'Payment method', 'Payment status', 'Order status', 'Created at'],
    ...orders.map((order) => [
      order.id,
      order.shopper_name,
      order.shopper_phone,
      order.item_count,
      order.total,
      order.payment_method,
      order.payment_status,
      order.status,
      order.created_at,
    ]),
  ];
  const csv = rows
    .map((row) => row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'bazaario-orders-page.csv';
  link.click();
  URL.revokeObjectURL(url);
}

function formatStatus(status: string) {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

const ORDER_STATUS_TONE: Record<string, string> = {
  placed: 'bg-sky-50 text-sky-700 border-sky-200',
  confirmed: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  packed: 'bg-violet-50 text-violet-700 border-violet-200',
  shipped: 'bg-blue-50 text-blue-700 border-blue-200',
  out_for_delivery: 'bg-amber-50 text-amber-700 border-amber-200',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

const PAYMENT_STATUS_TONE: Record<string, string> = {
  paid: 'bg-emerald-600/10 text-emerald-700',
  pending: 'bg-amber-500/10 text-amber-700',
  failed: 'bg-rose-500/10 text-rose-700',
  refunded: 'bg-slate-500/10 text-slate-700',
};

function shortId(id: string) {
  return `#${id.slice(0, 8).toUpperCase()}`;
}

export default function AdminOrdersView() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<OrderTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const activeStatus = TABS.find((tab) => tab.id === activeTab)?.status;
  const { data, isLoading, isError, error, refetch } = useAdminOrders({
    status: activeStatus,
    q: searchQuery.trim() || undefined,
    page,
    limit: 20,
  });
  const orders = data?.orders ?? [];
  const meta = data?.meta;
  const updateStatus = useUpdateAdminOrderStatus();

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900 flex antialiased">
      <AdminSidebar
        activeTab="orders"
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <AdminHeaderNav onOpenSidebar={() => setMobileSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">Orders</h1>
            <p className="mt-1 text-sm text-slate-500">Order records from the marketplace database.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white rounded-2xl border border-gray-200/80 p-4">
              <span className="text-[11px] font-bold text-slate-400 block mb-1">Matching orders</span>
              <span className="text-2xl font-black text-slate-900">{meta?.total ?? '—'}</span>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200/80 p-4">
              <span className="text-[11px] font-bold text-slate-400 block mb-1">Current page</span>
              <span className="text-2xl font-black text-slate-900">{meta ? `${meta.page} / ${meta.totalPages}` : '—'}</span>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-5 overflow-x-auto border-b border-gray-200/80 text-xs font-bold text-slate-500">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setPage(1);
                  }}
                  className={`pb-2 -mb-px transition border-b-2 ${
                    activeTab === tab.id
                      ? 'border-[#10b981] text-[#064e3b] font-black'
                      : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="relative w-full sm:max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search order ID, shopper or phone"
                  className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500"
                />
              </label>
              <button
                type="button"
                onClick={() => exportOrders(orders)}
                disabled={!orders.length}
                className="bg-white border border-gray-200 hover:bg-slate-50 disabled:opacity-50 text-slate-700 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                Export page CSV
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs overflow-hidden">
            {isLoading ? (
              <p className="p-8 text-center text-sm text-slate-500">Loading orders…</p>
            ) : isError ? (
              <div className="p-8 text-center text-sm text-rose-700" role="alert">
                <p>{error instanceof Error ? error.message : 'Orders could not be loaded.'}</p>
                <button type="button" onClick={() => refetch()} className="mt-2 font-bold underline">Try again</button>
              </div>
            ) : orders.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-[10px] font-black uppercase text-slate-400 bg-slate-50/50">
                      <th className="py-3 px-4">Order</th>
                      <th className="py-3 px-4">Shopper</th>
                      <th className="py-3 px-4">Items</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Payment</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-slate-800">
                    {orders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 font-bold text-slate-900">{shortId(order.id)}</td>
                        <td className="py-3 px-4">
                          <span className="block font-semibold">{order.shopper_name || '—'}</span>
                          {order.shopper_phone && <span className="text-slate-500">{order.shopper_phone}</span>}
                        </td>
                        <td className="py-3 px-4">{order.item_count ?? '—'}</td>
                        <td className="py-3 px-4 font-black">₹{Number(order.total).toLocaleString('en-IN')}</td>
                        <td className="py-3 px-4">
                          <span className="block">{formatStatus(order.payment_method)}</span>
                          <span className={`inline-block mt-1 rounded-full px-2 py-0.5 text-[10px] font-black ${PAYMENT_STATUS_TONE[order.payment_status] ?? 'bg-slate-100 text-slate-600'}`}>
                            {formatStatus(order.payment_status)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                        <select
                          value={order.status}
                          onChange={(e) => updateStatus.mutate({ orderId: order.id, status: e.target.value })}
                          className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-[10px] font-bold capitalize"
                        >
                          {['placed','confirmed','packed','shipped','out_for_delivery','delivered','cancelled'].map((s) => (
                            <option key={s} value={s}>{formatStatus(s)}</option>
                          ))}
                        </select>
                      </td>
                        <td className="py-3 px-4 text-slate-500">{new Date(order.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="p-8 text-center text-sm text-slate-500">No orders match the selected filters.</p>
            )}
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-xs text-slate-500">Page {meta.page} of {meta.totalPages}</span>
              <button
                type="button"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
