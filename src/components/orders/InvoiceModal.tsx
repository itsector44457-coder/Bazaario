'use client';

import React from 'react';
import Image from 'next/image';
import { X, Printer, Download, FileText, Store, Phone, BadgeCheck } from 'lucide-react';
import { useOrder } from '@/lib/hooks/useOrders';
import type { Order } from '@/lib/api/types';

interface InvoiceModalProps {
  orderId: string;
  onClose: () => void;
}

function formatInr(value: number | undefined | null): string {
  return `₹${Number(value ?? 0).toLocaleString('en-IN')}`;
}

function paymentStatusLabel(status: Order['payment_status']): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'paid':
      return { label: 'Payment Received', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'failed':
      return { label: 'Payment Failed', className: 'bg-red-50 text-red-700 border-red-200' };
    case 'refunded':
      return { label: 'Refunded', className: 'bg-gray-100 text-gray-700 border-gray-200' };
    default:
      return { label: 'Pay on Delivery', className: 'bg-amber-50 text-amber-700 border-amber-200' };
  }
}

function prettyPaymentMethod(method?: string): string {
  switch ((method || '').toLowerCase()) {
    case 'cod':
      return 'Cash on Delivery';
    case 'razorpay':
      return 'Online (Razorpay)';
    case 'upi':
      return 'UPI';
    default:
      return method ? method.replace(/_/g, ' ').toUpperCase() : 'Cash on Delivery';
  }
}

export default function InvoiceModal({ orderId, onClose }: InvoiceModalProps) {
  const { data: order, isLoading } = useOrder(orderId);

  const handlePrint = () => window.print();

  const addr = (order?.address_snapshot ?? {}) as Record<string, string>;
  const addressLines = [
    addr.address_line,
    addr.area,
    [addr.city, addr.pincode].filter(Boolean).join(' '),
  ]
    .filter(Boolean)
    .join(', ');

  const invoiceNo = `#BZ-${order ? order.id.slice(0, 8).toUpperCase() : orderId.slice(0, 8).toUpperCase()}`;
  const orderDate = order
    ? new Date(order.created_at).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';

  const payStatus = paymentStatusLabel(order?.payment_status ?? 'pending');

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 bazaario-invoice-root"
      role="dialog"
      aria-modal="true"
      aria-label="Order invoice"
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
@media print {
  @page { size: A4; margin: 12mm; }
  body * { visibility: hidden !important; }
  .bazaario-invoice-sheet, .bazaario-invoice-sheet * { visibility: visible !important; }
  .bazaario-invoice-sheet {
    position: absolute !important;
    left: 0 !important;
    top: 0 !important;
    width: 100% !important;
    max-height: none !important;
    overflow: visible !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    border: 0 !important;
  }
  .bazaario-invoice-overlay { background: #fff !important; backdrop-filter: none !important; }
  .bazaario-invoice-toolbar { display: none !important; }
}
`,
        }}
      />

      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-xs bazaario-invoice-overlay"
        onClick={onClose}
      />

      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
        {/* Toolbar (screen only, hidden while printing) */}
        <div className="bazaario-invoice-toolbar px-5 sm:px-6 py-4 border-b border-gray-100 bg-gray-50/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
              <FileText className="w-4.5 h-4.5 text-[#059669] stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-gray-950 text-sm truncate">Tax Invoice</h3>
              <p className="text-[11px] text-gray-400 truncate">
                {invoiceNo} · {orderDate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              disabled={isLoading || !order}
              className="hidden sm:inline-flex items-center gap-1.5 bg-[#059669] hover:bg-[#047857] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold py-2 px-3.5 rounded-xl shadow-2xs transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 stroke-[2.2]" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={isLoading || !order}
              className="inline-flex items-center gap-1.5 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 text-xs font-bold py-2 px-3.5 rounded-xl transition cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 stroke-[2.2]" />
              <span className="hidden sm:inline">PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="w-8 h-8 rounded-xl border border-gray-200 hover:bg-gray-50 flex items-center justify-center text-gray-400 hover:text-gray-600 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Invoice sheet */}
        <div className="bazaario-invoice-sheet overflow-y-auto bg-white">
          {/* Brand accent strip */}
          <div className="h-1.5 w-full bg-gradient-to-r from-[#059669] via-emerald-400 to-[#064e3b]" />

          <div className="px-6 sm:px-10 py-8 space-y-7">
            {isLoading || !order ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-full border-4 border-emerald-100 border-t-[#059669] animate-spin" />
                <p className="text-xs font-bold text-gray-500">Preparing your invoice…</p>
              </div>
            ) : (
              <>
                {/* 1. Brand header */}
                <div className="flex items-start justify-between gap-6 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="relative w-11 h-14 shrink-0">
                      <Image
                        src="/Images/logo-cropped.png"
                        alt="Bazaario"
                        fill
                        className="object-contain"
                      />
                    </div>
                    <div className="leading-tight">
                      <p className="text-2xl font-black tracking-tight text-[#064e3b]">
                        Bazaario
                      </p>
                      <p className="text-[11px] font-bold text-gray-500 mt-0.5">
                        Bazaario Marketplace Pvt. Ltd.
                      </p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        Hyperlocal marketplace · Mumbai, India
                      </p>
                      <p className="text-[10px] text-gray-400">
                        connect@bazaario.online · bazaario.online
                      </p>
                    </div>
                  </div>

                  <div className="text-right space-y-1.5">
                    <p className="text-lg font-black tracking-tight text-gray-950 uppercase">
                      Tax Invoice
                    </p>
                    <div className="inline-flex flex-col items-end gap-1 text-[11px]">
                      <p className="text-gray-500">
                        Invoice No:{' '}
                        <span className="font-black text-gray-950">{invoiceNo}</span>
                      </p>
                      <p className="text-gray-500">
                        Order Date:{' '}
                        <span className="font-bold text-gray-800">{orderDate}</span>
                      </p>
                      <p className="text-gray-500">
                        Payment:{' '}
                        <span className="font-bold text-gray-800">
                          {prettyPaymentMethod(order.payment_method)}
                        </span>
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10px] font-black px-2.5 py-1 rounded-full border ${payStatus.className}`}
                    >
                      <BadgeCheck className="w-3 h-3 stroke-[2.4]" />
                      {payStatus.label}
                    </span>
                  </div>
                </div>

                {/* 2. Billed-to / fulfilment strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-gray-100 bg-emerald-50/40 p-4 space-y-1.5">
                    <p className="text-[10px] font-black uppercase tracking-wider text-[#059669]">
                      Billed To
                    </p>
                    <p className="text-sm font-extrabold text-gray-950">
                      {order.shopper_name || addr.name || addr.label || 'Bazaario Customer'}
                    </p>
                    {(order.shopper_phone || addr.phone) && (
                      <p className="text-[11px] text-gray-500 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-gray-400" />
                        {order.shopper_phone || addr.phone}
                      </p>
                    )}
                    <p className="text-[11px] text-gray-500 leading-relaxed">
                      {addressLines || 'Address as captured at checkout'}
                    </p>
                    {addr.label && (
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">
                        {addr.label} address
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4 space-y-1.5">
                    <p className="text-[10px] font-black uppercase tracking-wider text-gray-500">
                      Fulfilled By
                    </p>
                    <div className="space-y-2">
                      {(order.items ?? []).length > 0 ? (
                        Array.from(
                          new Set(
                            (order.items ?? []).map(
                              (i) => i.shop_name || 'Local Bazaario Store'
                            )
                          )
                        ).map((shopName) => (
                          <p
                            key={shopName}
                            className="text-xs font-bold text-gray-800 flex items-center gap-1.5"
                          >
                            <Store className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                            {shopName}
                          </p>
                        ))
                      ) : (
                        <p className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                          <Store className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                          Local Bazaario Store
                        </p>
                      )}
                      <p className="text-[10px] text-gray-400 leading-relaxed">
                        Items packed and shipped by verified neighbourhood sellers on the
                        Bazaario marketplace.
                      </p>
                    </div>
                  </div>
                </div>

                {/* 3. Items table */}
                <div className="rounded-2xl border border-gray-100 overflow-hidden">
                  <div className="bg-[#064e3b] text-white grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_5rem_4.5rem_6.5rem] items-center gap-2 px-4 py-2.5 text-[10px] font-black uppercase tracking-wider">
                    <span>Item Description</span>
                    <span className="hidden sm:block text-center">Rate</span>
                    <span className="hidden sm:block text-center">Qty</span>
                    <span className="text-right">Amount</span>
                  </div>

                  <div className="divide-y divide-gray-100">
                    {(order.items ?? []).length > 0 ? (
                      (order.items ?? []).map((item) => (
                        <div
                          key={item.id}
                          className="grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_5rem_4.5rem_6.5rem] items-center gap-2 px-4 py-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-gray-100 bg-[#edf5f0] shrink-0 flex items-center justify-center text-emerald-700/40 text-xs font-black">
                              {item.image_url ? (
                                <Image
                                  src={item.image_url}
                                  alt={item.name}
                                  fill
                                  className="object-cover"
                                />
                              ) : (
                                item.name.slice(0, 1).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-gray-950 truncate">
                                {item.name}
                              </p>
                              <p className="text-[10px] text-gray-400 truncate">
                                {item.shop_name || 'Bazaario seller'}
                              </p>
                            </div>
                          </div>
                          <p className="hidden sm:block text-xs font-semibold text-gray-600 text-center">
                            {formatInr(item.price)}
                          </p>
                          <p className="hidden sm:block text-xs font-semibold text-gray-600 text-center">
                            × {item.quantity}
                          </p>
                          <p className="text-xs font-black text-gray-950 text-right">
                            {formatInr(Number(item.price) * item.quantity)}
                          </p>
                        </div>
                      ))
                    ) : (
                      <div className="px-4 py-3 text-xs text-gray-500 font-semibold">
                        Bazaario marketplace order ({order.item_count ?? 1} item
                        {(order.item_count ?? 1) > 1 ? 's' : ''})
                      </div>
                    )}
                  </div>
                </div>

                {/* 4. Totals */}
                <div className="flex justify-end">
                  <div className="w-full sm:w-80 rounded-2xl border border-gray-100 bg-gray-50/60 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-500 font-semibold">Subtotal</span>
                      <span className="font-bold text-gray-800">
                        {formatInr(order.subtotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-500 font-semibold">Delivery</span>
                      <span className="font-bold text-gray-800">
                        {Number(order.delivery_charge) > 0
                          ? formatInr(order.delivery_charge)
                          : 'FREE'}
                      </span>
                    </div>
                    {Number(order.discount) > 0 && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500 font-semibold">
                          Coupon discount
                          {order.coupon_code ? ` (${order.coupon_code})` : ''}
                        </span>
                        <span className="font-bold text-[#059669]">
                          −{formatInr(order.discount)}
                        </span>
                      </div>
                    )}
                    <div className="border-t border-dashed border-gray-200 pt-2" />
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black text-gray-950">Total Paid</span>
                      <span className="text-lg font-black text-[#064e3b]">
                        {formatInr(order.total)}
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400 text-right">
                      Inclusive of all applicable taxes (GST)
                    </p>
                  </div>
                </div>

                {/* 5. Footer */}
                <div className="rounded-2xl bg-[#064e3b] text-white px-5 py-4 flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <p className="text-xs font-black">Thank you for shopping local 🧺</p>
                    <p className="text-[10px] text-emerald-100/80 mt-0.5">
                      This is a computer-generated invoice and does not require a signature.
                    </p>
                  </div>
                  <p className="text-[10px] text-emerald-100/70">
                    Generated {new Date().toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
