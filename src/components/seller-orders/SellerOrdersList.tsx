'use client';

import React from 'react';
import { Bike, ChevronRight, Clock3, Inbox, ShoppingBag } from 'lucide-react';

export interface SellerOrderSummary {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone?: string;
  customerOrdersCount?: number;
  customerAvatar?: string;
  timeAgo: string;
  fulfilmentType: 'delivery' | 'pickup';
  paymentMethod: 'UPI' | 'Card' | 'COD' | 'Razorpay';
  paymentStatusLabel?: string;
  itemCount: number;
  totalAmount: number;
  status: 'new' | 'preparing' | 'ready' | 'out_for_delivery' | 'completed' | 'cancelled';
  deliveryAddress: string;
  customerNote?: string;
  items: {
    name: string;
    sku: string;
    variant: string;
    quantity: number;
    price: number;
    image?: string;
  }[];
  earnings?: {
    itemTotal: number;
    deliveryFee: number;
    commissionRate: number;
    commissionAmount: number;
    commissionGst: number;
    netReceived: number;
  };
  payoutDateText: string;
  acceptRemainingSeconds?: number;
}

interface SellerOrdersListProps {
  orders: SellerOrderSummary[];
  selectedOrderId?: string | null;
  onSelectOrder: (orderId: string) => void;
  isLoading?: boolean;
  emptyTitle?: string;
  emptyText?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  className?: string;
}

const STATUS_STYLES: Record<SellerOrderSummary['status'], { label: string; pill: string; dot: string }> = {
  new: { label: 'New', pill: 'bg-amber-50 text-amber-700 ring-amber-600/20', dot: 'bg-amber-500' },
  preparing: { label: 'Preparing', pill: 'bg-sky-50 text-sky-700 ring-sky-600/20', dot: 'bg-sky-500' },
  ready: { label: 'Ready', pill: 'bg-violet-50 text-violet-700 ring-violet-600/20', dot: 'bg-violet-500' },
  out_for_delivery: { label: 'Out for delivery', pill: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20', dot: 'bg-indigo-500' },
  completed: { label: 'Delivered', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', dot: 'bg-emerald-500' },
  cancelled: { label: 'Cancelled', pill: 'bg-rose-50 text-rose-700 ring-rose-600/20', dot: 'bg-rose-500' },
};

function initialsOf(name: string): string {
  return name
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function formatCountdown(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function StatusPill({ status }: { status: SellerOrderSummary['status'] }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ring-1 ring-inset ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}

function FulfilmentIcon({ type }: { type: SellerOrderSummary['fulfilmentType'] }) {
  return type === 'delivery' ? (
    <Bike className="h-3.5 w-3.5 shrink-0 text-slate-400" />
  ) : (
    <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-slate-400" />
  );
}

function AcceptTimerChip({ seconds }: { seconds: number }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-600 ring-1 ring-rose-600/15 ring-inset">
      <Clock3 className="h-3 w-3" />
      Accept in {formatCountdown(seconds)}
    </span>
  );
}

function EmptyState({
  title,
  text,
  actionLabel,
  onAction,
}: {
  title: string;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Inbox className="h-8 w-8" strokeWidth={1.5} />
      </span>
      <h3 className="mt-4 text-[15px] font-extrabold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-slate-500">{text}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-xl bg-[#064e3b] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#065f46]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="divide-y divide-slate-100" aria-busy="true" aria-label="Loading orders">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-4 px-5 py-4">
          <div className="h-10 w-10 shrink-0 rounded-full bg-slate-200/80" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3.5 w-40 rounded bg-slate-200/80" />
            <div className="h-3 w-56 max-w-full rounded bg-slate-200/60" />
          </div>
          <div className="hidden h-6 w-24 rounded-full bg-slate-200/80 sm:block" />
          <div className="h-4 w-16 rounded bg-slate-200/80" />
        </div>
      ))}
    </div>
  );
}

/**
 * Professional orders table (desktop) + card list (mobile) ek hi data se.
 * Row click → order detail drawer khulta hai (parent handle karta hai).
 */
export default function SellerOrdersList({
  orders,
  selectedOrderId,
  onSelectOrder,
  isLoading = false,
  emptyTitle = 'No orders in this tab',
  emptyText = 'Check back later or switch filter tabs above.',
  emptyActionLabel,
  onEmptyAction,
  className = '',
}: SellerOrdersListProps) {
  if (isLoading) {
    return (
      <div className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm ${className}`}>
        <LoadingSkeleton />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm ${className}`}>
        <EmptyState title={emptyTitle} text={emptyText} actionLabel={emptyActionLabel} onAction={onEmptyAction} />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm ${className}`}>
      {/* ── Desktop / tablet pro table ─────────────────────────────────── */}
      <div className="hidden md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              <th scope="col" className="px-5 py-3.5">Order</th>
              <th scope="col" className="px-4 py-3.5">Customer</th>
              <th scope="col" className="px-4 py-3.5">Items</th>
              <th scope="col" className="px-4 py-3.5">Payment</th>
              <th scope="col" className="px-4 py-3.5 text-right">Amount</th>
              <th scope="col" className="px-4 py-3.5">Status</th>
              <th scope="col" className="px-5 py-3.5 text-right"><span className="sr-only">View</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((order) => {
              const isSelected = order.id === selectedOrderId;
              const firstItem = order.items[0];
              return (
                <tr
                  key={order.id}
                  onClick={() => onSelectOrder(order.id)}
                  className={`cursor-pointer transition-colors ${
                    isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  {/* Order */}
                  <td className="px-5 py-4 whitespace-nowrap">
                    <p className="text-[13px] font-extrabold text-slate-900">{order.orderNumber}</p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                      {order.timeAgo}
                      {order.acceptRemainingSeconds ? <AcceptTimerChip seconds={order.acceptRemainingSeconds} /> : null}
                    </p>
                  </td>

                  {/* Customer */}
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-black text-emerald-800">
                        {initialsOf(order.customerName)}
                      </span>
                      <span className="min-w-0">
                        <span className="block max-w-[180px] truncate text-[13px] font-bold text-slate-800">
                          {order.customerName}
                        </span>
                        {order.customerPhone && (
                          <span className="block text-xs text-slate-400">{order.customerPhone}</span>
                        )}
                      </span>
                    </div>
                  </td>

                  {/* Items */}
                  <td className="px-4 py-4">
                    <p className="text-[13px] font-semibold text-slate-700">
                      {order.itemCount} item{order.itemCount === 1 ? '' : 's'}
                    </p>
                    {firstItem && (
                      <p className="mt-0.5 max-w-[190px] truncate text-xs text-slate-400">
                        {firstItem.name} × {firstItem.quantity}
                        {order.items.length > 1 ? ` +${order.items.length - 1} more` : ''}
                      </p>
                    )}
                  </td>

                  {/* Payment / fulfilment */}
                  <td className="px-4 py-4 whitespace-nowrap">
                    <p className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-700 capitalize">
                      <FulfilmentIcon type={order.fulfilmentType} />
                      {order.fulfilmentType}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">{order.paymentMethod}</p>
                  </td>

                  {/* Amount */}
                  <td className="px-4 py-4 text-right whitespace-nowrap">
                    <span className="text-[15px] font-extrabold text-slate-900 tabular-nums">
                      ₹{order.totalAmount.toLocaleString('en-IN')}
                    </span>
                  </td>

                  {/* Status */}
                  <td className="px-4 py-4 whitespace-nowrap">
                    <StatusPill status={order.status} />
                  </td>

                  {/* Action */}
                  <td className="px-5 py-4 text-right">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      View
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Mobile cards ───────────────────────────────────────────────── */}
      <div className="divide-y divide-slate-100 md:hidden">
        {orders.map((order) => {
          const isSelected = order.id === selectedOrderId;
          const firstItem = order.items[0];
          return (
            <button
              key={order.id}
              type="button"
              onClick={() => onSelectOrder(order.id)}
              className={`flex w-full items-start gap-3 px-4 py-4 text-left transition-colors ${
                isSelected ? 'bg-emerald-50/70' : 'active:bg-slate-50'
              }`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-black text-emerald-800">
                {initialsOf(order.customerName)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-extrabold text-slate-900">{order.orderNumber}</span>
                  <StatusPill status={order.status} />
                </span>
                <span className="mt-0.5 block truncate text-[13px] font-semibold text-slate-700">
                  {order.customerName}
                  <span className="font-normal text-slate-400"> · {order.timeAgo}</span>
                </span>
                {firstItem && (
                  <span className="mt-0.5 block truncate text-xs text-slate-400">
                    {firstItem.name} × {firstItem.quantity}
                    {order.items.length > 1 ? ` +${order.items.length - 1} more` : ''}
                  </span>
                )}
                <span className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500 capitalize">
                    <FulfilmentIcon type={order.fulfilmentType} />
                    {order.fulfilmentType} · {order.paymentMethod}
                    {order.acceptRemainingSeconds ? (
                      <span className="ml-1"><AcceptTimerChip seconds={order.acceptRemainingSeconds} /></span>
                    ) : null}
                  </span>
                  <span className="text-[15px] font-extrabold text-slate-900 tabular-nums">
                    ₹{order.totalAmount.toLocaleString('en-IN')}
                  </span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
