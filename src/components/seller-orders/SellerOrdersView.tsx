'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Download,
  Search,
  ChevronDown,
  X,
} from 'lucide-react';
import {
  useSellerOrders,
  useUpdateSellerOrderStatus,
  useSellerDashboard,
} from '@/lib/hooks/useSeller';
import { useAuthStore } from '@/lib/store/authStore';
import type { Order } from '@/lib/api/types';
import SellerOrdersList, { SellerOrderSummary } from './SellerOrdersList';
import SellerOrderDetail from './SellerOrderDetail';

const ORDER_ACCEPT_WINDOW_SECONDS = 30 * 60; // backend auto-cancels unpaid 'placed' orders after 30 minutes

function mapOrderStatusToTab(
  status: Order['status']
): SellerOrderSummary['status'] {
  switch (status) {
    case 'confirmed':
      return 'preparing';
    case 'packed':
    case 'shipped':
      return 'ready';
    case 'out_for_delivery':
      return 'out_for_delivery';
    case 'delivered':
      return 'completed';
    case 'cancelled':
      return 'cancelled';
    default:
      return 'new';
  }
}

function getNextBackendStatus(current: string): string {
  switch (current) {
    case 'placed':
      return 'confirmed';
    case 'confirmed':
      return 'packed';
    case 'packed':
    case 'shipped':
      return 'out_for_delivery';
    case 'out_for_delivery':
      return 'delivered';
    default:
      return 'confirmed';
  }
}

function formatTimeAgo(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

type OrderStatusTab = SellerOrderSummary['status'] | 'all';

interface SellerOrdersViewProps {
  className?: string;
}

export default function SellerOrdersView({ className = '' }: SellerOrdersViewProps) {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<OrderStatusTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { data: sellerOrdersData, isLoading } = useSellerOrders({
    status: statusFilter || undefined,
  });
  const { data: sellerDashboard } = useSellerDashboard();
  const updateStatusMutation = useUpdateSellerOrderStatus();

  const rawStatusMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const o of sellerOrdersData?.orders ?? []) {
      map[o.id] = o.status;
    }
    return map;
  }, [sellerOrdersData]);

  const commissionRate = useMemo(() => {
    const rate = Number(sellerDashboard?.shop?.commission_rate);
    return Number.isFinite(rate) && rate > 0 ? rate : null;
  }, [sellerDashboard]);

  const orders: SellerOrderSummary[] = useMemo(() => {
    const rawOrders = sellerOrdersData?.orders ?? [];

    const ordersByShopper = new Map<string, number>();
    for (const o of rawOrders) {
      const key = o.shopper_name ?? o.shopper_phone ?? o.id;
      ordersByShopper.set(key, (ordersByShopper.get(key) ?? 0) + 1);
    }

    return rawOrders.map((o) => {
      const subtotal = Number(o.subtotal ?? o.total ?? 0);
      const deliveryFee = Number(o.delivery_charge ?? 0);
      const shopperKey = o.shopper_name ?? o.shopper_phone ?? o.id;
      const addr = (o.address_snapshot ?? {}) as Record<string, unknown>;
      const hasAddress = Boolean(addr.address_line || addr.city);
      const payMethodRaw = (o.payment_method || 'cod').toLowerCase();
      const paymentMethod: SellerOrderSummary['paymentMethod'] =
        payMethodRaw === 'cod' ? 'COD' : payMethodRaw === 'card' ? 'Card' : payMethodRaw === 'razorpay' ? 'Razorpay' : 'UPI';

      const earnings =
        commissionRate !== null
          ? (() => {
              const commAmt = Math.round(subtotal * commissionRate * 100) / 100;
              const commGst = Math.round(commAmt * 0.18 * 100) / 100;
              return {
                itemTotal: subtotal,
                deliveryFee,
                commissionRate,
                commissionAmount: commAmt,
                commissionGst: commGst,
                netReceived: Math.max(0, Math.round((subtotal - commAmt - commGst) * 100) / 100),
              };
            })()
          : undefined;

      const acceptRemaining =
        o.status === 'placed'
          ? Math.max(
              0,
              ORDER_ACCEPT_WINDOW_SECONDS -
                Math.floor((Date.now() - new Date(o.created_at).getTime()) / 1000)
            )
          : 0;

      return {
        id: o.id,
        orderNumber: `#BZ-${o.id.slice(0, 8).toUpperCase()}`,
        customerName: o.shopper_name || 'Bazaario Customer',
        customerPhone: o.shopper_phone || undefined,
        customerOrdersCount: ordersByShopper.get(shopperKey),
        customerAvatar: undefined,
        timeAgo: formatTimeAgo(o.created_at),
        fulfilmentType: hasAddress ? 'delivery' : 'pickup',
        paymentMethod,
        itemCount: (o.items ?? []).reduce((sum, it) => sum + Number(it.quantity ?? 1), 0) || 1,
        totalAmount: Number(o.total ?? subtotal),
        status: mapOrderStatusToTab(o.status),
        deliveryAddress: hasAddress
          ? [addr.address_line, addr.area, addr.city, addr.pincode].filter(Boolean).join(', ')
          : 'Store pickup · Customer collects from your counter',
        items: (o.items ?? []).map((it) => ({
          name: it.name,
          sku: `SKU ${String(it.product_id || it.id).slice(0, 8).toUpperCase()}`,
          variant: `Qty ${it.quantity}`,
          quantity: Number(it.quantity ?? 1),
          price: Number(it.price ?? 0),
          image: it.image_url || undefined,
        })),
        earnings,
        payoutDateText:
          o.payment_status === 'paid' ? 'Included in the next weekly payout' : 'Settles on delivery completion',
        acceptRemainingSeconds: acceptRemaining > 0 ? acceptRemaining : undefined,
      };
    });
  }, [sellerOrdersData, commissionRate]);

  const filterTabs: { key: OrderStatusTab; label: string; count?: number }[] = [
    { key: 'all', label: 'All orders', count: orders.length },
    { key: 'new', label: 'New', count: orders.filter((o) => o.status === 'new').length },
    { key: 'preparing', label: 'Preparing', count: orders.filter((o) => o.status === 'preparing').length },
    { key: 'ready', label: 'Ready', count: orders.filter((o) => o.status === 'ready').length },
    { key: 'out_for_delivery', label: 'Out for delivery', count: orders.filter((o) => o.status === 'out_for_delivery').length },
    { key: 'completed', label: 'Completed', count: orders.filter((o) => o.status === 'completed').length },
    { key: 'cancelled', label: 'Cancelled', count: orders.filter((o) => o.status === 'cancelled').length },
  ];

  const handleSelectOrder = (id: string) => {
    setSelectedOrderId(id);
  };

  const closeOrderDetail = () => {
    setSelectedOrderId(null);
  };

  const handleStatusChange = async (id: string, nextStatus: string) => {
    try {
      await updateStatusMutation.mutateAsync({ orderId: id, status: nextStatus });
      setStatusFeedback(`Order updated to ${nextStatus.replace(/_/g, ' ')}.`);
    } catch (err) {
      setStatusFeedback(err instanceof Error ? err.message : 'Failed to update order status');
    }
  };

  const handleAcceptOrder = (id: string) => {
    const nextBackend = getNextBackendStatus(rawStatusMap[id] ?? 'placed');
    void handleStatusChange(id, nextBackend);
  };

  const handleRejectOrder = (id: string) => {
    void handleStatusChange(id, 'cancelled');
  };

  const handleExportCsv = () => {
    const rows = [
      ['Order', 'Customer', 'Placed', 'Items', 'Total (INR)', 'Status'],
      ...orders.map((o) => [
        o.orderNumber,
        o.customerName,
        o.timeAgo,
        String(o.itemCount),
        String(o.totalAmount),
        o.status,
      ]),
    ];
    const csv = rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bazaario-seller-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredOrders = orders.filter((o) => {
    if (activeTab !== 'all' && o.status !== activeTab) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNumber = o.orderNumber.toLowerCase().includes(q);
      const matchCustomer = o.customerName.toLowerCase().includes(q);
      return matchNumber || matchCustomer;
    }

    return true;
  });

  const selectedOrder = selectedOrderId
    ? orders.find((o) => o.id === selectedOrderId)
    : undefined;

  const firstTabWithOrders = filterTabs.find(
    (t) => t.key !== 'all' && (t.count ?? 0) > 0
  )?.key;
  const emptyTitle = searchQuery.trim()
    ? 'No orders match your search'
    : orders.length === 0
      ? 'No orders yet'
      : 'No orders in this tab';
  const emptyText = searchQuery.trim()
    ? 'Try a different order ID or customer name.'
    : orders.length === 0
      ? 'New incoming orders will appear here in real time.'
      : 'Check back later — ya koi aur tab dekho jisme orders hain.';
  const emptyActionLabel = searchQuery.trim() ? 'Clear search' : 'View orders';
  const handleEmptyAction = () => {
    if (searchQuery.trim()) {
      setSearchQuery('');
    } else if (firstTabWithOrders) {
      setActiveTab(firstTabWithOrders);
    } else {
      setActiveTab('all');
    }
  };

  useEffect(() => {
    if (!selectedOrder) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [selectedOrder]);

  if (!isAuthenticated) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center space-y-3">
        <h2 className="text-xl font-extrabold text-gray-900">Sign in to manage your shop orders</h2>
        <p className="text-xs text-gray-500">
          Incoming orders, live acceptance timers and payouts are tied to your seller account.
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
    <div className={`space-y-6 select-none ${className}`}>
      {statusFeedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center justify-between">
          <span>{statusFeedback}</span>
          <button
            type="button"
            onClick={() => setStatusFeedback(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 1. Page Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
            Orders
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {isLoading
              ? 'Loading your shop orders…'
              : `${orders.length} order${orders.length === 1 ? '' : 's'} · ₹${orders
                  .reduce((s, o) => s + o.totalAmount, 0)
                  .toLocaleString('en-IN')} total`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Status Source Selector */}
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="appearance-none bg-white border border-gray-200 rounded-xl px-4 py-2 pr-8 text-xs font-bold text-gray-700 outline-none focus:border-[#059669] cursor-pointer shadow-2xs"
            >
              <option value="">All statuses</option>
              <option value="placed">New (placed)</option>
              <option value="confirmed">Preparing</option>
              <option value="out_for_delivery">Out for delivery</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Export Button */}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={orders.length === 0}
            className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-bold text-gray-700 transition shadow-2xs flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-gray-600" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* 2. Status Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {filterTabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setSelectedOrderId(null);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                isActive
                  ? 'bg-[#064e3b] text-white shadow-xs'
                  : 'bg-white hover:bg-gray-100 text-gray-600 border border-gray-100'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`w-4 h-4 rounded-full text-[10px] font-black flex items-center justify-center ${
                    isActive ? 'bg-[#f59e0b] text-[#78350f]' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 3. Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 stroke-[2.2]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by order ID or customer"
          className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 placeholder-gray-400 outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/20 transition shadow-2xs"
        />
      </div>

      {/* 4. Professional orders table */}
      <SellerOrdersList
        orders={filteredOrders}
        selectedOrderId={selectedOrder?.id ?? null}
        onSelectOrder={handleSelectOrder}
        isLoading={isLoading}
        emptyTitle={emptyTitle}
        emptyText={emptyText}
        emptyActionLabel={emptyActionLabel}
        onEmptyAction={handleEmptyAction}
      />

      {/* 5. Order detail — right slide-over drawer */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-[60]"
          role="dialog"
          aria-modal="true"
          aria-label={`Order ${selectedOrder.orderNumber} details`}
        >
          <div
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={closeOrderDetail}
          />
          <aside className="absolute top-0 right-0 h-dvh w-full animate-in overflow-y-auto bg-[#f1f5f9] p-3 shadow-2xl duration-300 slide-in-from-right sm:max-w-[640px] sm:p-5">
            <div className="mb-2 flex items-center justify-end">
              <button
                type="button"
                onClick={closeOrderDetail}
                aria-label="Close order details"
                className="rounded-xl bg-white p-2 text-slate-500 shadow-sm ring-1 ring-slate-200/70 transition hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <SellerOrderDetail
              order={selectedOrder}
              onAcceptOrder={handleAcceptOrder}
              onRejectOrder={handleRejectOrder}
              onBackMobile={closeOrderDetail}
            />
          </aside>
        </div>
      )}
    </div>
  );
}
