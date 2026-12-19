'use client';

import React, { useMemo, useState } from 'react';
import { Banknote, CheckCircle2, Percent, RefreshCw } from 'lucide-react';
import AdminSidebar from './AdminSidebar';
import AdminHeaderNav from './AdminHeaderNav';
import {
  useAdminCommission,
  useAdminDashboard,
  useAdminPayouts,
  useProcessAdminPayouts,
  useUpdateAdminCommission,
} from '@/lib/hooks/useAdmin';

const formatCurrency = (value: number) =>
  `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function AdminCommissionView() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [draftRates, setDraftRates] = useState<Record<string, string>>({});
  const [payoutStatusFilter, setPayoutStatusFilter] = useState('all');

  const [simOrderValue, setSimOrderValue] = useState<number>(2499);
  const [simRate, setSimRate] = useState<number>(8);

  const dashboard = useAdminDashboard();
  const commissionQuery = useAdminCommission();
  const payoutsQuery = useAdminPayouts({
    status: payoutStatusFilter === 'all' ? undefined : payoutStatusFilter,
    limit: 50,
  });
  const updateCommission = useUpdateAdminCommission();
  const processPayouts = useProcessAdminPayouts();

  const shops = useMemo(() => commissionQuery.data ?? [], [commissionQuery.data]);
  const payouts = useMemo(() => payoutsQuery.data?.payouts ?? [], [payoutsQuery.data]);

  const showToast = (text: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ text, tone });
    setTimeout(() => setToast(null), 3200);
  };

  const handleSaveShopRate = async (shopId: string, fallbackRate: number) => {
    const raw = draftRates[shopId] ?? String(fallbackRate);
    const rate = Number(raw);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      showToast('Commission rate must be between 0 and 100.', 'err');
      return;
    }
    try {
      await updateCommission.mutateAsync({ shopId, rate });
      setDraftRates((prev) => {
        const next = { ...prev };
        delete next[shopId];
        return next;
      });
      showToast('Commission rate updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update commission rate.', 'err');
    }
  };

  const handleProcessPendingPayouts = async () => {
    try {
      const res = await processPayouts.mutateAsync();
      showToast(`Processed ${res.processed_count ?? 0} pending payout(s).`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to process payouts.', 'err');
    }
  };

  const simCommission = Math.round(simOrderValue * (simRate / 100) * 100) / 100;
  const simGst = Math.round(simCommission * 0.18 * 100) / 100;
  const sellerReceives = Math.max(0, Math.round((simOrderValue - simCommission - simGst) * 100) / 100);

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900 flex antialiased">
      <AdminSidebar
        activeTab="finance"
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <AdminHeaderNav onOpenSidebar={() => setMobileSidebarOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
                Commission &amp; Payouts
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage live per-shop commission rates and payout settlements from PostgreSQL.
              </p>
            </div>
            <button
              type="button"
              disabled={processPayouts.isPending || (dashboard.data?.pending_payouts ?? 0) === 0}
              onClick={handleProcessPendingPayouts}
              className="self-start sm:self-auto px-4 py-2.5 bg-[#059669] hover:bg-[#047857] disabled:opacity-50 text-white text-xs font-black rounded-xl shadow-xs transition inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${processPayouts.isPending ? 'animate-spin' : ''}`} />
              <span>Process pending payouts</span>
            </button>
          </div>

          {toast && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
                toast.tone === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toast.text}</span>
            </div>
          )}

          {/* Live Summary Banner */}
          <div className="bg-[#064e3b] rounded-2xl p-6 text-white shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <span className="text-[10px] font-black tracking-wider text-emerald-300 uppercase block">
                Pending Payout Queue
              </span>
              <p className="text-3xl font-black tracking-tight mt-1">
                {formatCurrency(dashboard.data?.pending_payouts_amount ?? 0)}
              </p>
              <p className="text-xs text-emerald-200 mt-1">
                {dashboard.data?.pending_payouts ?? 0} pending payout record(s)
              </p>
            </div>
            <div>
              <span className="text-[10px] font-black tracking-wider text-emerald-300 uppercase block">
                Total Commission Earned
              </span>
              <p className="text-3xl font-black tracking-tight mt-1">
                {formatCurrency(dashboard.data?.total_commission ?? 0)}
              </p>
              <p className="text-xs text-emerald-200 mt-1">
                Across {dashboard.data?.total_orders ?? 0} orders
              </p>
            </div>
            <div>
              <span className="text-[10px] font-black tracking-wider text-emerald-300 uppercase block">
                Active Shops
              </span>
              <p className="text-3xl font-black tracking-tight mt-1">
                {dashboard.data?.active_shops ?? 0}
              </p>
              <p className="text-xs text-emerald-200 mt-1">
                GMV: {formatCurrency(dashboard.data?.total_gmv ?? 0)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Shop Commission Rates */}
            <section className="lg:col-span-7 bg-white rounded-2xl border border-gray-200/80 shadow-2xs p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Percent className="w-4 h-4 text-[#059669]" />
                <h2 className="text-sm font-black text-slate-900">Shop commission rates</h2>
              </div>

              {commissionQuery.isLoading ? (
                <div className="h-32 rounded-xl bg-gray-100 animate-pulse" />
              ) : commissionQuery.isError ? (
                <p className="text-xs text-rose-600">
                  {commissionQuery.error instanceof Error
                    ? commissionQuery.error.message
                    : 'Unable to load commission rates.'}
                </p>
              ) : shops.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  No approved shops registered yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-gray-100 text-[10px] uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="py-2.5 pr-3">Shop</th>
                        <th className="py-2.5 px-3">Category</th>
                        <th className="py-2.5 px-3">Rate (%)</th>
                        <th className="py-2.5 pl-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {shops.map((shop) => {
                        const value = draftRates[shop.id] ?? String(shop.commission_rate ?? 0);
                        return (
                          <tr key={shop.id}>
                            <td className="py-3 pr-3 font-bold text-slate-900">
                              {shop.name}
                            </td>
                            <td className="py-3 px-3 text-slate-500">
                              {shop.category_name || '—'}
                            </td>
                            <td className="py-3 px-3">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                step="0.5"
                                value={value}
                                onChange={(e) =>
                                  setDraftRates((prev) => ({
                                    ...prev,
                                    [shop.id]: e.target.value,
                                  }))
                                }
                                className="w-20 rounded-lg border border-gray-200 px-2 py-1 text-xs font-bold text-slate-900 outline-none focus:border-[#059669]"
                              />
                            </td>
                            <td className="py-3 pl-3 text-right">
                              <button
                                type="button"
                                disabled={updateCommission.isPending}
                                onClick={() =>
                                  handleSaveShopRate(shop.id, Number(shop.commission_rate ?? 0))
                                }
                                className="rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-50 px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
                              >
                                Save
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Commission Simulator */}
            <section className="lg:col-span-5 bg-white rounded-2xl border border-gray-200/80 shadow-2xs p-5 space-y-4">
              <h2 className="text-sm font-black text-slate-900">Commission simulator</h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Order value (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={simOrderValue}
                    onChange={(e) => setSimOrderValue(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 font-bold outline-none focus:border-[#059669]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Rate (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={simRate}
                    onChange={(e) => setSimRate(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 font-bold outline-none focus:border-[#059669]"
                  />
                </div>
              </div>
              <div className="rounded-xl bg-[#f8faf9] border border-gray-100 p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Commission ({simRate}%)</span>
                  <span className="font-bold text-rose-600">-{formatCurrency(simCommission)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">GST on commission (18%)</span>
                  <span className="font-bold text-rose-600">-{formatCurrency(simGst)}</span>
                </div>
                <div className="pt-2 border-t border-gray-200 flex justify-between text-sm font-black">
                  <span className="text-slate-900">Seller receives</span>
                  <span className="text-[#059669]">{formatCurrency(sellerReceives)}</span>
                </div>
              </div>
            </section>
          </div>

          {/* Payout History Queue */}
          <section className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Banknote className="w-4 h-4 text-[#059669]" />
                <h2 className="text-sm font-black text-slate-900">Payouts queue &amp; history</h2>
              </div>
              <select
                value={payoutStatusFilter}
                onChange={(e) => setPayoutStatusFilter(e.target.value)}
                className="rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-[#059669]"
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="processed">Processed</option>
              </select>
            </div>

            {payoutsQuery.isLoading ? (
              <div className="h-24 rounded-xl bg-gray-100 animate-pulse" />
            ) : payouts.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No payouts recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-gray-100 text-[10px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="py-2.5 pr-3">Shop</th>
                      <th className="py-2.5 px-3">Gross</th>
                      <th className="py-2.5 px-3">Commission</th>
                      <th className="py-2.5 px-3">Net payout</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 pl-3">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {payouts.map((payout) => (
                      <tr key={payout.id}>
                        <td className="py-3 pr-3 font-bold text-slate-900">{payout.shop_name || '—'}</td>
                        <td className="py-3 px-3">{formatCurrency(Number(payout.amount))}</td>
                        <td className="py-3 px-3 text-rose-600">{formatCurrency(Number(payout.commission))}</td>
                        <td className="py-3 px-3 font-black text-[#059669]">{formatCurrency(Number(payout.net))}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                              payout.status === 'processed'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {payout.status}
                          </span>
                        </td>
                        <td className="py-3 pl-3 text-slate-500">
                          {new Date(payout.created_at).toLocaleDateString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
