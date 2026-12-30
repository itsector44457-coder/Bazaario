'use client';
import {
  useSellerEarnings,
  useSellerOrders,
  useSellerSettings,
  useUpdateSellerSettings,
  useRequestSellerPayout,
} from '@/lib/hooks/useSeller';
import { useAuthStore } from '@/lib/store/authStore';
import type { Order } from '@/lib/api/types';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Download,
  Percent,
  Landmark,
  CheckCircle2,
  Calendar,
  TrendingUp,
  Search,
  X,
  Building2,
  FileSpreadsheet,
} from 'lucide-react';

interface TransactionItem {
  id: string;
  orderId: string;
  date: string;
  gross: number;
  commission: number;
  gst: number;
  net: number;
  status: 'Pending' | 'In next payout' | 'Paid' | 'Refunded' | 'Cancelled';
}

interface PayoutHistoryItem {
  id: string;
  payoutDate: string;
  amount: number;
  bankAccount: string;
  reference: string;
  status: 'Paid' | 'Processing';
}

interface SellerEarningsViewProps {
  className?: string;
}

const EXAMPLE_SALE = 2499;

export default function SellerEarningsView({ className = '' }: SellerEarningsViewProps) {
  const [activeTab, setActiveTab] = useState<'transactions' | 'payouts'>('transactions');
  const [hoveredWeek, setHoveredWeek] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [isDownloadToast, setIsDownloadToast] = useState(false);

  // Bank Account State (populated from seller settings; never hardcoded)
  const [bankDetails, setBankDetails] = useState({
    bankName: '',
    accountNumber: '',
    accountHolder: '',
    ifsc: '',
  });

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { data: earningsData, isLoading: earningsLoading } = useSellerEarnings();
  const requestPayout = useRequestSellerPayout();
  const { data: sellerOrdersData } = useSellerOrders({ limit: 50 });
  const { data: sellerShop } = useSellerSettings();
  const updateSettingsMutation = useUpdateSellerSettings();
  const [bankToast, setBankToast] = useState<string | null>(null);

  // Sync bank fields from the shop record once it loads (render-phase
  // adjustment — also stops the settings poll from clobbering modal edits).
  const [bankSyncedFor, setBankSyncedFor] = useState<string | null>(null);
  if (sellerShop && bankSyncedFor !== sellerShop.id) {
    setBankSyncedFor(sellerShop.id);
    setBankDetails((prev) => ({
      bankName: sellerShop.bank_name || '',
      accountNumber: sellerShop.bank_account || prev.accountNumber,
      ifsc: sellerShop.ifsc_code || prev.ifsc,
      accountHolder: sellerShop.owner_name || sellerShop.name || prev.accountHolder,
    }));
  }

  const commissionRate = earningsData ? Number(earningsData.commission_rate ?? 0) : null;

  const liveTransactions: TransactionItem[] = React.useMemo(() => {
    const raw = sellerOrdersData?.orders ?? [];
    return raw.map((o: Order) => {
      const rate = commissionRate ?? 0;
      const gross = Number(o.subtotal ?? o.total ?? 0);
      const comm = o.status === 'cancelled' ? 0 : Math.round(gross * (rate / 100) * 100) / 100;
      const gst = o.status === 'cancelled' ? 0 : Math.round(comm * 0.18 * 100) / 100;
      const net = o.status === 'cancelled' ? 0 : Math.max(0, Math.round((gross - comm - gst) * 100) / 100);
      const status: TransactionItem['status'] =
        o.status === 'cancelled'
          ? 'Cancelled'
          : o.payment_status === 'paid' && o.status === 'delivered'
            ? 'Paid'
            : o.status === 'delivered'
              ? 'In next payout'
              : 'Pending';
      return {
        id: o.id,
        orderId: `#BZ-${o.id.slice(0, 8).toUpperCase()}`,
        date: new Date(o.created_at).toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        gross,
        commission: comm,
        gst,
        net,
        status,
      };
    });
  }, [sellerOrdersData, commissionRate]);

  const livePayouts: PayoutHistoryItem[] = React.useMemo(() => {
    return (earningsData?.payouts ?? []).map((p) => ({
      id: `#PAY-${p.id.slice(0, 8).toUpperCase()}`,
      payoutDate: new Date(p.processed_at || p.created_at).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      amount: Number(p.net ?? p.amount ?? 0),
      bankAccount: sellerShop?.bank_account
        ? `Bank ••••${sellerShop.bank_account.slice(-4)}`
        : 'Payout account on file',
      reference: p.id.slice(0, 12).toUpperCase(),
      status: p.status === 'completed' || p.status === 'paid' ? 'Paid' : 'Processing',
    }));
  }, [earningsData, sellerShop]);

  const chartData = React.useMemo(() => {
    return [...(earningsData?.monthly ?? [])]
      .reverse()
      .map((m) => {
        const earned = Number(m.net_payout ?? 0);
        const commission = Number(m.commission ?? 0);
        const total = Math.max(1, Number(m.revenue ?? earned + commission));
        return {
          label: new Date(m.month).toLocaleDateString('en-IN', { month: 'short' }),
          earned,
          commission,
          total,
        };
      });
  }, [earningsData]);

  const dynamicMaxChart = Math.max(1, ...chartData.map((d) => Math.ceil(d.total * 1.15)));
  const chartGridlineValues = [dynamicMaxChart, Math.round(dynamicMaxChart * 2 / 3), Math.round(dynamicMaxChart / 3), 0];

  const summary = earningsData?.summary;
  const settledVal = Math.round(Number(summary?.settled_earnings ?? 0));
  const pendingVal = Math.max(
    0,
    Math.round(Number(summary?.net_earnings ?? 0) - Number(summary?.settled_earnings ?? 0))
  );
  const netVal = Math.round(Number(summary?.net_earnings ?? 0));
  const commVal = Math.round(Number(summary?.total_commission ?? 0));

  const exampleCommission =
    commissionRate !== null
      ? Math.round(EXAMPLE_SALE * commissionRate * 100) / 100
      : null;
  const exampleGst =
    exampleCommission !== null ? Math.round(exampleCommission * 0.18 * 100) / 100 : null;
  const exampleNet =
    exampleCommission !== null && exampleGst !== null
      ? Math.round((EXAMPLE_SALE - exampleCommission - exampleGst) * 100) / 100
      : null;

  const filteredTransactions = liveTransactions.filter((tx) =>
    tx.orderId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tx.status.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tx.date.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSaveBankDetails = async () => {
    try {
      await updateSettingsMutation.mutateAsync({
        bank_account: bankDetails.accountNumber,
        ifsc_code: bankDetails.ifsc,
        bank_name: bankDetails.bankName,
      });
      setBankToast('Bank details updated successfully!');
    } catch (err) {
      setBankToast(err instanceof Error ? err.message : 'Unable to save bank details');
    }
    setIsBankModalOpen(false);
    setTimeout(() => setBankToast(null), 3000);
  };

  const handleDownloadStatement = () => {
    const rows = [
      ['Type', 'Reference', 'Date', 'Gross (INR)', 'Commission (INR)', 'GST (INR)', 'Net (INR)', 'Status'],
      ...liveTransactions.map((tx) => [
        'Order',
        tx.orderId,
        tx.date,
        String(tx.gross),
        String(tx.commission),
        String(tx.gst),
        String(tx.net),
        tx.status,
      ]),
      ...livePayouts.map((p) => [
        'Payout',
        p.id,
        p.payoutDate,
        '',
        '',
        '',
        String(p.amount),
        p.status,
      ]),
    ];
    const csv = rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bazaario-earnings-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setIsDownloadToast(true);
    setTimeout(() => setIsDownloadToast(false), 3000);
  };

  if (!isAuthenticated) {
    return (
      <div className={`bg-white rounded-3xl border border-gray-100 p-10 text-center space-y-3 ${className}`}>
        <h2 className="text-xl font-extrabold text-gray-900">Sign in to view your earnings</h2>
        <p className="text-xs text-gray-500">
          Revenue, commission breakdown and payout history are tied to your seller account.
        </p>
        <Link
          href="/login?role=seller"
          className="inline-flex items-center px-6 py-2.5 rounded-xl bg-[#059669] text-white text-xs font-bold hover:bg-[#047857]"
        >
          Sign In as Seller
        </Link>
      </div>
    );
  }

  return (
    <div className={`w-full space-y-6 select-none ${className}`}>
      {/* ── 1. Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-950 tracking-tight">
            Earnings & Payouts
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1 font-medium">
            Commission is deducted per order. Settled earnings are paid out automatically, every day.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadStatement}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white hover:bg-gray-50 border border-gray-200 text-xs sm:text-sm font-bold text-gray-800 transition shadow-2xs hover:border-gray-300 active:scale-95 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#059669] stroke-[2.2]" />
          <span>Download statement</span>
        </button>
      </div>

      {/* ── 2. Top 4 Metric Cards (Grid layout exactly matching screenshot) ── */}
      {bankToast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-xl">
          {bankToast}
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: Next payout (Highlighted Emerald Card) */}
        <div className="bg-[#053d2e] rounded-3xl p-5 sm:p-6 text-white shadow-md relative overflow-hidden flex flex-col justify-between">
          <div className="absolute -right-6 -bottom-6 w-28 h-28 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="space-y-1">
            <span className="text-xs font-semibold text-emerald-200 tracking-wide uppercase">
              Settled payout
            </span>
            <div className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight pt-1">
              ₹{settledVal.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/10 flex items-center gap-2 text-xs font-bold text-amber-300">
            <Calendar className="w-4 h-4 text-amber-300 stroke-[2.2]" />
            <span>Paid out daily</span>
          </div>
        </div>

        {/* Card 2: Pending settlement */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/80 shadow-2xs flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-gray-500 tracking-wide">
              Pending settlement
            </span>
            <div className="text-2xl sm:text-3xl font-black text-gray-950 tracking-tight pt-1">
              ₹{pendingVal.toLocaleString('en-IN')}
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-4 font-medium">
            Orders in return window
          </p>
        </div>

        {/* Card 3: Net earnings */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/80 shadow-2xs flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-gray-500 tracking-wide">
              Net earnings
            </span>
            <div className="text-2xl sm:text-3xl font-black text-gray-950 tracking-tight pt-1">
              ₹{netVal.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs font-bold text-[#059669] mt-4">
            <TrendingUp className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>
              {commissionRate !== null ? `After ${commissionRate}% commission` : 'Net of platform commission'}
            </span>
          </div>
        </div>

        {/* Card 4: Commission paid */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-200/80 shadow-2xs flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-gray-500 tracking-wide">
              Commission paid
            </span>
            <div className="text-2xl sm:text-3xl font-black text-[#d97706] tracking-tight pt-1">
              ₹{commVal.toLocaleString('en-IN')}
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-4 font-medium">
            {commissionRate !== null ? `${commissionRate}% across ${liveTransactions.length} orders` : `${liveTransactions.length} settled orders`}
          </p>
        </div>
      </div>

      {/* ── 3. Middle Section: Weekly Chart + Commission Breakdown & Bank ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        {/* Left: Stacked Bar Chart (8 Columns on desktop) */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-gray-200/80 p-5 sm:p-6 shadow-2xs flex flex-col justify-between">
          {/* Chart Header with Legend */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-base sm:text-lg font-black text-gray-950">
                Earnings trend
              </h2>
              <p className="text-xs text-gray-500 font-medium">
                Monthly net share vs Bazaario commission
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-gray-700">
                <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]" />
                You earned
              </span>
              <span className="flex items-center gap-1.5 text-gray-700">
                <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]" />
                Commission
              </span>
            </div>
          </div>

          {/* Interactive Stacked Bar Chart with Grid Lines */}
          <div className="relative pt-6 pb-2">
            {/* Horizontal Grid lines with Y-Axis Values */}
            <div className="absolute inset-x-0 inset-y-6 flex flex-col justify-between pointer-events-none">
              {chartGridlineValues.map((val) => (
                <div key={val} className="w-full flex items-center gap-2">
                  <span className="text-[10px] font-bold text-gray-400 w-12 text-right">
                    {val >= 1000 ? `₹${Math.round(val / 1000)}k` : `₹${val}`}
                  </span>
                  <div className="flex-1 border-b border-gray-100" />
                </div>
              ))}
            </div>

            {/* Bars Container (or empty state before any earnings) */}
            {chartData.length === 0 ? (
              <div className="pl-14 pr-2 pt-2 h-56 sm:h-64 flex items-center justify-center text-xs text-gray-400 font-semibold">
                {earningsLoading ? 'Loading your earnings trend…' : 'No earnings recorded yet — they will appear here after your first settled order.'}
              </div>
            ) : (
            <div className="pl-14 pr-2 pt-2 h-56 sm:h-64 flex items-end justify-between gap-2 sm:gap-4 relative z-10">
              {chartData.map((item, idx) => {
                const totalPct = Math.max(6, (item.total / dynamicMaxChart) * 100);
                const earnedPct = (item.earned / item.total) * 100;
                const commissionPct = 100 - earnedPct;
                const isHovered = hoveredWeek === idx;

                return (
                  <div
                    key={idx}
                    className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer relative"
                    onMouseEnter={() => setHoveredWeek(idx)}
                    onMouseLeave={() => setHoveredWeek(null)}
                  >
                    {/* Tooltip on hover */}
                    {isHovered && (
                      <div className="absolute -top-14 bg-gray-900 text-white rounded-xl py-1.5 px-3 text-[11px] font-bold shadow-lg z-20 whitespace-nowrap animate-in fade-in zoom-in-95 pointer-events-none">
                        <div className="text-emerald-400">Net: ₹{item.earned.toLocaleString('en-IN')}</div>
                        <div className="text-amber-400">Comm: ₹{item.commission.toLocaleString('en-IN')}</div>
                      </div>
                    )}

                    {/* Stacked Bar Column */}
                    <div
                      style={{ height: `${totalPct}%` }}
                      className={`w-full max-w-[42px] rounded-t-lg overflow-hidden flex flex-col-reverse transition-all duration-300 ${isHovered ? 'scale-105 filter drop-shadow-md' : 'opacity-95'
                        }`}
                    >
                      {/* Bottom green: You earned */}
                      <div
                        style={{ height: `${earnedPct}%` }}
                        className="w-full bg-[#10b981] transition-all"
                      />
                      {/* Top amber: Commission */}
                      <div
                        style={{ height: `${commissionPct}%` }}
                        className="w-full bg-[#f59e0b] transition-all"
                      />
                    </div>

                    {/* X-axis date label */}
                    <span
                      className={`text-[10px] sm:text-xs font-bold mt-2.5 transition truncate ${isHovered ? 'text-gray-950 font-black' : 'text-gray-400'
                        }`}
                    >
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
            )}
          </div>
        </div>

        {/* Right: Commission Rate Card & Bank Account Card (4 Columns on desktop) */}
        <div className="lg:col-span-4 space-y-4 sm:space-y-5">
          {/* Card 1: Your Commission Rate */}
          <div className="bg-white rounded-3xl border border-gray-200/80 p-5 shadow-2xs space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-700">
                  <Percent className="w-5 h-5 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-gray-950">
                    Your commission rate
                  </h3>
                  <p className="text-xs text-gray-400 font-medium">
                    Deducted per order
                  </p>
                </div>
              </div>

              <div className="text-2xl font-black text-gray-950 tracking-tight">
                {commissionRate !== null ? `${commissionRate}%` : '—'}
              </div>
            </div>

            {/* Example Calculation Box */}
            {exampleNet !== null ? (
            <div className="bg-[#fcfdfd] border border-gray-150 rounded-2xl p-4 space-y-2 text-xs">
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                EXAMPLE · ₹{EXAMPLE_SALE.toLocaleString('en-IN')} SALE
              </span>

              <div className="flex justify-between text-gray-700 font-semibold pt-1">
                <span>Sale price</span>
                <span className="text-gray-950">₹{EXAMPLE_SALE.toLocaleString('en-IN')}.00</span>
              </div>

              <div className="flex justify-between text-gray-700 font-semibold">
                <span>Commission {commissionRate}%</span>
                <span className="text-rose-600 font-bold">-₹{exampleCommission!.toFixed(2)}</span>
              </div>

              <div className="flex justify-between text-gray-700 font-semibold">
                <span>GST 18% on commission</span>
                <span className="text-rose-600 font-bold">-₹{exampleGst!.toFixed(2)}</span>
              </div>

              <div className="border-t border-gray-200/80 pt-2.5 flex justify-between items-center font-black">
                <span className="text-gray-900">You receive</span>
                <span className="text-[#059669] text-sm sm:text-base font-black">
                  ₹{exampleNet!.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
            ) : (
              <div className="bg-[#fcfdfd] border border-gray-150 rounded-2xl p-4 text-xs text-gray-500 font-semibold">
                Your live commission rate and a worked payout example will appear here once your
                shop earnings load.
              </div>
            )}
          </div>

          {/* Card 2: Verified Payout Bank Account */}
          <div className="bg-white rounded-3xl border border-gray-200/80 p-4 sm:p-5 shadow-2xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-200/70 flex items-center justify-center text-[#0284c7] shrink-0">
                <Landmark className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs sm:text-sm font-black text-gray-900 truncate">
                  {bankDetails.accountNumber
                    ? `${bankDetails.bankName || 'Bank'} ••••${bankDetails.accountNumber.slice(-4)}`
                    : 'Add your payout bank account'}
                </h4>
                <div className="flex items-center gap-1.5 text-[11px] font-bold mt-0.5">
                  {bankDetails.accountNumber ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />
                      <span className="text-[#059669]">Verified payout account</span>
                    </>
                  ) : (
                    <span className="text-gray-400">Tap “Change” to add your settlement account</span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsBankModalOpen(true)}
              className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 transition shadow-2xs shrink-0 cursor-pointer"
            >
              Change
            </button>
          </div>
        </div>
      </div>

      {/* ── 4. Bottom Table: Order Transactions & Payout History ── */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-2xs overflow-hidden">
        {/* Table Header Tabs & Search */}
        <div className="p-4 sm:p-5 border-b border-gray-150 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('transactions')}
              className={`pb-1 text-sm font-black transition relative cursor-pointer ${activeTab === 'transactions'
                  ? 'text-gray-950'
                  : 'text-gray-400 hover:text-gray-700'
                }`}
            >
              Order transactions
              {activeTab === 'transactions' && (
                <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#059669] rounded-full" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('payouts')}
              className={`pb-1 text-sm font-black transition relative cursor-pointer ${activeTab === 'payouts'
                  ? 'text-gray-950'
                  : 'text-gray-400 hover:text-gray-700'
                }`}
            >
              Payout history
              {activeTab === 'payouts' && (
                <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#059669] rounded-full" />
              )}
            </button>
          </div>

          {/* Quick Search inside Table */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by order ID or date..."
              className="w-full pl-9 pr-3 py-1.5 bg-[#f8faf9] border border-gray-200 rounded-xl text-xs text-gray-900 outline-none focus:border-[#059669]"
            />
          </div>

          <button
            type="button"
            disabled={requestPayout.isPending}
            onClick={() => requestPayout.mutate()}
            className="rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-50 text-white text-xs font-bold px-4 py-2 cursor-pointer"
          >
            {requestPayout.isPending ? 'Requesting...' : 'Request payout'}
          </button>
        </div>

        {/* Content Tab 1: Order Transactions Table */}
        {activeTab === 'transactions' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-[#fcfdfd] border-b border-gray-150 text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                <tr>
                  <th className="py-3 px-5">ORDER</th>
                  <th className="py-3 px-5">DATE</th>
                  <th className="py-3 px-5">GROSS</th>
                  <th className="py-3 px-5">COMMISSION</th>
                  <th className="py-3 px-5">GST</th>
                  <th className="py-3 px-5">NET</th>
                  <th className="py-3 px-5">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-semibold text-gray-800">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-gray-400 text-xs">
                      No transactions found matching &quot;{searchQuery}&quot;
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-gray-50/70 transition">
                      <td className="py-3.5 px-5 font-black text-gray-950">
                        {tx.orderId}
                      </td>
                      <td className="py-3.5 px-5 text-gray-500">{tx.date}</td>
                      <td className="py-3.5 px-5 font-bold text-gray-900">
                        ₹{tx.gross.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-5 text-rose-600 font-bold">
                        {tx.commission === 0 ? '₹0' : `-₹${Math.abs(tx.commission).toFixed(2)}`}
                      </td>
                      <td className="py-3.5 px-5 text-rose-600 font-bold">
                        {tx.gst === 0 ? '₹0' : `-₹${Math.abs(tx.gst).toFixed(2)}`}
                      </td>
                      <td className="py-3.5 px-5 font-black text-gray-950">
                        {tx.net === 0 ? '₹0' : `₹${tx.net.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
                      </td>
                      <td className="py-3.5 px-5">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-black ${tx.status === 'Pending'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : tx.status === 'In next payout'
                                ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                : tx.status === 'Paid'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                        >
                          {tx.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Content Tab 2: Payout History Table */}
        {activeTab === 'payouts' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-[#fcfdfd] border-b border-gray-150 text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                <tr>
                  <th className="py-3 px-5">PAYOUT ID</th>
                  <th className="py-3 px-5">DATE</th>
                  <th className="py-3 px-5">AMOUNT</th>
                  <th className="py-3 px-5">BANK ACCOUNT</th>
                  <th className="py-3 px-5">UTR / REF</th>
                  <th className="py-3 px-5">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-semibold text-gray-800">
                {livePayouts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400 text-xs">
                      No payouts recorded yet. Settled earnings are paid out automatically every day.
                    </td>
                  </tr>
                ) : (
                livePayouts.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50/70 transition">
                    <td className="py-3.5 px-5 font-black text-gray-950">{p.id}</td>
                    <td className="py-3.5 px-5 text-gray-500">{p.payoutDate}</td>
                    <td className="py-3.5 px-5 font-black text-[#059669] text-sm">
                      ₹{p.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-5 text-gray-700">{p.bankAccount}</td>
                    <td className="py-3.5 px-5 font-mono text-[11px] text-gray-500">
                      {p.reference}
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Change Bank Account Modal ── */}
      {isBankModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setIsBankModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-gray-150 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-150">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#059669]" />
                <h3 className="text-base font-black text-gray-950">Payout Bank Account</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsBankModalOpen(false)}
                className="p-1 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Bank Name
                </label>
                <input
                  type="text"
                  value={bankDetails.bankName}
                  onChange={(e) =>
                    setBankDetails({ ...bankDetails, bankName: e.target.value })
                  }
                  className="w-full p-2.5 bg-[#f8faf9] border border-gray-200 rounded-xl font-bold text-gray-900 outline-none focus:border-[#059669]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Account Number
                </label>
                <input
                  type="text"
                  value={bankDetails.accountNumber}
                  onChange={(e) =>
                    setBankDetails({ ...bankDetails, accountNumber: e.target.value })
                  }
                  className="w-full p-2.5 bg-[#f8faf9] border border-gray-200 rounded-xl font-bold text-gray-900 outline-none focus:border-[#059669]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  IFSC Code
                </label>
                <input
                  type="text"
                  value={bankDetails.ifsc}
                  onChange={(e) =>
                    setBankDetails({ ...bankDetails, ifsc: e.target.value.toUpperCase() })
                  }
                  className="w-full p-2.5 bg-[#f8faf9] border border-gray-200 rounded-xl font-bold text-gray-900 outline-none focus:border-[#059669]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Account Holder Name
                </label>
                <input
                  type="text"
                  value={bankDetails.accountHolder}
                  onChange={(e) =>
                    setBankDetails({ ...bankDetails, accountHolder: e.target.value })
                  }
                  className="w-full p-2.5 bg-[#f8faf9] border border-gray-200 rounded-xl font-bold text-gray-900 outline-none focus:border-[#059669]"
                />
              </div>

              <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200/80 text-[11px] text-amber-800">
                ⚠️ Bank account changes require penny verification and take up to 24 hours to take effect.
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsBankModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 font-bold text-xs text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveBankDetails}
                className="px-4 py-2 rounded-xl bg-[#064e3b] hover:bg-[#059669] text-white font-bold text-xs shadow-xs"
              >
                Save Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Download statement toast notification */}
      {isDownloadToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-gray-900 text-white rounded-2xl p-4 shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom duration-200 border border-gray-700">
          <FileSpreadsheet className="w-5 h-5 text-[#10b981]" />
          <div className="text-xs">
            <p className="font-bold">Statement downloaded</p>
            <p className="text-gray-400">bazaario-earnings-{new Date().toISOString().slice(0, 10)}.csv</p>
          </div>
        </div>
      )}
    </div>
  );
}
