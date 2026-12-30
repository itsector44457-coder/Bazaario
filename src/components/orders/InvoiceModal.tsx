'use client';

import React, { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { X, Printer, Download, FileText, Store, Phone, Loader2 } from 'lucide-react';
import { useOrder } from '@/lib/hooks/useOrders';
import type { Order, OrderItem } from '@/lib/api/types';

interface InvoiceModalProps {
  orderId: string;
  onClose: () => void;
}

function formatInr(value: number | undefined | null): string {
  return `₹${Number(value ?? 0).toLocaleString('en-IN')}`;
}

function prettyPaymentMethod(method?: string): string {
  switch ((method || '').toLowerCase()) {
    case 'cod':
      return 'Cash on Delivery';
    case 'razorpay':
      return 'Online (Razorpay)';
    case 'upi':
      return 'UPI';
    case 'card':
      return 'Card';
    default:
      return method ? method.replace(/_/g, ' ').toUpperCase() : 'Cash on Delivery';
  }
}

interface PaymentStamp {
  text: string;
  sub: string;
  totalLabel: string;
  stampClassName: string;
}

function paymentStampInfo(order: Order): PaymentStamp {
  switch (order.payment_status) {
    case 'paid':
      return {
        text: 'PAID',
        sub: 'Payment received',
        totalLabel: 'Total Paid',
        stampClassName: 'border-emerald-600 text-emerald-700 bg-emerald-50/70',
      };
    case 'refunded':
      return {
        text: 'REFUNDED',
        sub: 'Amount refunded',
        totalLabel: 'Total (Refunded)',
        stampClassName: 'border-gray-500 text-gray-600 bg-gray-50/70',
      };
    case 'failed':
      return {
        text: 'FAILED',
        sub: 'Payment failed',
        totalLabel: 'Amount Payable',
        stampClassName: 'border-red-500 text-red-600 bg-red-50/70',
      };
    default:
      return {
        text: 'UNPAID',
        sub: (order.payment_method || '').toLowerCase() === 'cod' ? 'Pay on delivery' : 'Payment pending',
        totalLabel: 'Amount Payable',
        stampClassName: 'border-amber-500 text-amber-600 bg-amber-50/70',
      };
  }
}

// ── Amount in words (Indian numbering: lakh / crore) ──────────────────────────
const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitWords(n: number): string {
  if (n < 20) return ONES[n];
  const tens = Math.floor(n / 10);
  const rest = n % 10;
  return TENS[tens] + (rest ? ` ${ONES[rest]}` : '');
}

function threeDigitWords(n: number): string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const head = hundreds ? `${ONES[hundreds]} Hundred` : '';
  const tail = rest ? twoDigitWords(rest) : '';
  return [head, tail].filter(Boolean).join(' ');
}

function amountInWords(value: number): string {
  const total = Math.abs(Number(value) || 0);
  const rupees = Math.floor(total);
  const paise = Math.round((total - rupees) * 100);
  if (rupees === 0 && paise === 0) return 'Rupees Zero Only';

  const parts: string[] = [];
  const crore = Math.floor(rupees / 10000000);
  const lakh = Math.floor((rupees % 10000000) / 100000);
  const thousand = Math.floor((rupees % 100000) / 1000);
  const rest = rupees % 1000;
  if (crore > 0) parts.push(`${crore < 100 ? twoDigitWords(crore) : threeDigitWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitWords(thousand)} Thousand`);
  if (rest > 0) parts.push(threeDigitWords(rest));

  const main = `Rupees ${parts.join(' ')}`;
  return paise > 0 ? `${main} and Paise ${twoDigitWords(paise)} Only` : `${main} Only`;
}

// ── Shop grouping ─────────────────────────────────────────────────────────────
interface InvoiceShopGroup {
  key: string;
  name: string;
  photoUrl?: string;
  phone?: string;
  address?: string;
  city?: string;
  pincode?: string;
  gstin?: string;
  items: OrderItem[];
  subtotal: number;
}

function groupItemsByShop(items: OrderItem[]): InvoiceShopGroup[] {
  const groups: InvoiceShopGroup[] = [];
  const byKey = new Map<string, InvoiceShopGroup>();
  for (const item of items) {
    const key = item.shop_id || item.shop_name || 'bazaario-seller';
    let group = byKey.get(key);
    if (!group) {
      group = {
        key,
        name: item.shop_name || 'Bazaario Seller',
        photoUrl: item.shop_photo_url || undefined,
        phone: item.shop_phone || undefined,
        address: item.shop_address || undefined,
        city: item.shop_city || undefined,
        pincode: item.shop_pincode || undefined,
        gstin: item.shop_gstin || undefined,
        items: [],
        subtotal: 0,
      };
      byKey.set(key, group);
      groups.push(group);
    }
    group.items.push(item);
    group.subtotal += Number(item.price ?? 0) * Number(item.quantity ?? 1);
  }
  return groups;
}

function shopInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function InvoiceModal({ orderId, onClose }: InvoiceModalProps) {
  const { data: order, isLoading } = useOrder(orderId);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const handlePrint = () => window.print();

  const handleDownloadPdf = async () => {
    const el = sheetRef.current;
    if (!el || !order || isDownloading) return;
    setIsDownloading(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);
      const prevOverflow = el.style.overflow;
      const prevMaxHeight = el.style.maxHeight;
      el.style.overflow = 'visible';
      el.style.maxHeight = 'none';
      const canvas = await html2canvas(el, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      el.style.overflow = prevOverflow;
      el.style.maxHeight = prevMaxHeight;

      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
      const margin = 10;
      const pageWidth = 210;
      const pageHeight = 297;
      const imgWidth = pageWidth - margin * 2;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      const contentPerPage = pageHeight - margin * 2;

      let remaining = imgHeight;
      let yOffset = margin;
      pdf.addImage(imgData, 'JPEG', margin, yOffset, imgWidth, imgHeight);
      while (remaining > contentPerPage) {
        remaining -= contentPerPage;
        yOffset -= contentPerPage;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', margin, yOffset, imgWidth, imgHeight);
      }
      const safeInvoiceNo = invoiceNo.replace(/[^A-Z0-9-]/gi, '');
      pdf.save(`Bazaario-Invoice-${safeInvoiceNo}.pdf`);
    } catch (err) {
      console.error('PDF download failed, falling back to print', err);
      window.print();
    } finally {
      setIsDownloading(false);
    }
  };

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
  const orderTime = order
    ? new Date(order.created_at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
    : '';

  const stamp = order ? paymentStampInfo(order) : null;

  const shopGroups = useMemo(
    () => groupItemsByShop((order?.items ?? []) as OrderItem[]),
    [order]
  );
  const seller = shopGroups[0];
  const sellerAddressLine = seller
    ? [seller.address, seller.city, seller.pincode].filter(Boolean).join(', ')
    : '';

  return (
    <div
      className="bazaario-invoice-root fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6"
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
  .bazaario-invoice-sheet, .bazaario-invoice-sheet * { visibility: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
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
        className="bazaario-invoice-overlay absolute inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="animate-in relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl fade-in zoom-in-95">
        {/* Toolbar (screen only, hidden while printing) */}
        <div className="bazaario-invoice-toolbar flex items-center justify-between gap-3 border-b border-gray-100 bg-gray-50/70 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50">
              <FileText className="h-4.5 w-4.5 text-[#059669] stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-extrabold text-gray-950">Tax Invoice</h3>
              <p className="truncate text-[11px] text-gray-400">
                {invoiceNo} · {orderDate}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              disabled={isLoading || !order}
              className="hidden cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-gray-700 shadow-2xs transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:inline-flex"
            >
              <Printer className="h-3.5 w-3.5 stroke-[2.2]" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isLoading || !order || isDownloading}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#059669] px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isDownloading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5 stroke-[2.2]" />
              )}
              <span className="hidden sm:inline">{isDownloading ? 'Preparing…' : 'Download PDF'}</span>
              <span className="sm:hidden">{isDownloading ? '…' : 'PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-gray-200 text-gray-400 transition hover:bg-gray-50 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Invoice sheet */}
        <div ref={sheetRef} className="bazaario-invoice-sheet overflow-y-auto bg-white">
          {/* Brand accent strip */}
          <div className="h-1.5 w-full bg-gradient-to-r from-[#059669] via-emerald-400 to-[#064e3b]" />

          <div className="space-y-7 px-6 py-8 sm:px-10">
            {isLoading || !order ? (
              <div className="space-y-3 py-16 text-center">
                <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-emerald-100 border-t-[#059669]" />
                <p className="text-xs font-bold text-gray-500">Preparing your invoice…</p>
              </div>
            ) : (
              <>
                {/* 1. Seller (shop) header + invoice meta + payment stamp */}
                <div className="flex flex-wrap items-start justify-between gap-6">
                  <div className="min-w-0">
                    <p className="text-[10px] font-black tracking-wider text-[#059669] uppercase">
                      Sold by
                    </p>
                    <div className="mt-1.5 flex items-center gap-3">
                      {seller?.photoUrl ? (
                        <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-gray-200 bg-[#edf5f0]">
                          <Image src={seller.photoUrl} alt={seller.name} fill className="object-cover" />
                        </span>
                      ) : (
                        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#064e3b] text-base font-black text-white">
                          {seller ? shopInitials(seller.name) : 'BZ'}
                        </span>
                      )}
                      <div className="min-w-0 leading-tight">
                        <p className="max-w-[260px] truncate text-xl font-black tracking-tight text-gray-950">
                          {seller?.name || 'Local Bazaario Store'}
                        </p>
                        {sellerAddressLine && (
                          <p className="mt-0.5 max-w-[280px] text-[11px] leading-snug text-gray-500">
                            {sellerAddressLine}
                          </p>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-gray-400">
                          {seller?.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3 w-3" /> {seller.phone}
                            </span>
                          )}
                          {seller?.gstin && (
                            <span>
                              GSTIN: <span className="font-bold text-gray-600">{seller.gstin}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <p className="mt-3 text-[10px] text-gray-400">
                      Marketplace: <span className="font-bold text-gray-500">Bazaario</span> · bazaario.online ·
                      connect@bazaario.online
                    </p>
                  </div>

                  <div className="space-y-2 text-right">
                    <p className="text-lg font-black tracking-tight text-gray-950 uppercase">
                      Tax Invoice
                    </p>
                    <div className="space-y-1 text-[11px]">
                      <p className="text-gray-500">
                        Invoice No:{' '}
                        <span className="font-black text-gray-950">{invoiceNo}</span>
                      </p>
                      <p className="text-gray-500">
                        Order Date:{' '}
                        <span className="font-bold text-gray-800">
                          {orderDate}
                          {orderTime ? `, ${orderTime}` : ''}
                        </span>
                      </p>
                      <p className="text-gray-500">
                        Payment:{' '}
                        <span className="font-bold text-gray-800">
                          {prettyPaymentMethod(order.payment_method)}
                        </span>
                      </p>
                    </div>
                    {stamp && (
                      <div
                        className={`inline-block -rotate-6 rounded-lg border-[3px] px-4 py-1.5 text-center ${stamp.stampClassName}`}
                      >
                        <p className="text-base leading-none font-black tracking-[0.25em]">{stamp.text}</p>
                        <p className="mt-0.5 text-[9px] font-bold tracking-wide uppercase opacity-80">
                          {stamp.sub}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Billed-to / delivery strip */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5 rounded-2xl border border-gray-100 bg-emerald-50/40 p-4">
                    <p className="text-[10px] font-black tracking-wider text-[#059669] uppercase">
                      Billed To
                    </p>
                    <p className="text-sm font-extrabold text-gray-950">
                      {order.shopper_name || addr.name || addr.label || 'Bazaario Customer'}
                    </p>
                    {(order.shopper_phone || addr.phone) && (
                      <p className="flex items-center gap-1 text-[11px] text-gray-500">
                        <Phone className="h-3 w-3 text-gray-400" />
                        {order.shopper_phone || addr.phone}
                      </p>
                    )}
                    <p className="text-[11px] leading-relaxed text-gray-500">
                      {addressLines || 'Address as captured at checkout'}
                    </p>
                    {addr.label && (
                      <p className="text-[10px] font-bold tracking-wide text-gray-400 uppercase">
                        {addr.label} address
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5 rounded-2xl border border-gray-100 bg-gray-50/60 p-4">
                    <p className="text-[10px] font-black tracking-wider text-gray-500 uppercase">
                      {addressLines ? 'Delivery Address' : 'Fulfilment'}
                    </p>
                    {addressLines ? (
                      <>
                        <p className="text-sm font-extrabold text-gray-950">
                          {order.shopper_name || addr.name || 'Bazaario Customer'}
                        </p>
                        <p className="text-[11px] leading-relaxed text-gray-500">{addressLines}</p>
                      </>
                    ) : (
                      <p className="flex items-center gap-1.5 text-xs font-bold text-gray-800">
                        <Store className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                        Store pickup — customer collects from the shop counter
                      </p>
                    )}
                    <p className="text-[10px] leading-relaxed text-gray-400">
                      Items packed and shipped by verified neighbourhood sellers on the Bazaario
                      marketplace.
                    </p>
                  </div>
                </div>

                {/* 3. Items — per-shop grouped tables */}
                <div className="space-y-4">
                  {(order.items ?? []).length > 0 ? (
                    shopGroups.map((group) => (
                      <div key={group.key} className="overflow-hidden rounded-2xl border border-gray-100">
                        {/* Shop sub-header */}
                        <div className="flex items-center gap-2.5 border-b border-gray-100 bg-gray-50/70 px-4 py-2.5">
                          {group.photoUrl ? (
                            <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-white">
                              <Image src={group.photoUrl} alt={group.name} fill className="object-cover" />
                            </span>
                          ) : (
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#064e3b] text-[10px] font-black text-white">
                              {shopInitials(group.name)}
                            </span>
                          )}
                          <div className="min-w-0 leading-tight">
                            <p className="truncate text-xs font-extrabold text-gray-900">{group.name}</p>
                            <p className="truncate text-[10px] text-gray-400">
                              {[group.city, group.gstin ? `GSTIN ${group.gstin}` : ''].filter(Boolean).join(' · ')}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-[1fr_auto] items-center gap-2 bg-[#064e3b] px-4 py-2.5 text-[10px] font-black tracking-wider text-white uppercase sm:grid-cols-[1fr_5rem_4.5rem_6.5rem]">
                          <span>Item Description</span>
                          <span className="hidden text-center sm:block">Rate</span>
                          <span className="hidden text-center sm:block">Qty</span>
                          <span className="text-right">Amount</span>
                        </div>

                        <div className="divide-y divide-gray-100">
                          {group.items.map((item) => (
                            <div
                              key={item.id}
                              className="grid grid-cols-[1fr_auto] items-center gap-2 px-4 py-3 sm:grid-cols-[1fr_5rem_4.5rem_6.5rem]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-[#edf5f0] text-xs font-black text-emerald-700/40">
                                  {item.image_url ? (
                                    <Image src={item.image_url} alt={item.name} fill className="object-cover" />
                                  ) : (
                                    item.name.slice(0, 1).toUpperCase()
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-extrabold text-gray-950">{item.name}</p>
                                  <p className="truncate text-[10px] text-gray-400">
                                    <span className="hidden sm:inline">{item.shop_name || 'Bazaario seller'}</span>
                                    <span className="sm:hidden">
                                      × {item.quantity} · {formatInr(item.price)}
                                    </span>
                                  </p>
                                </div>
                              </div>
                              <p className="hidden text-center text-xs font-semibold text-gray-600 sm:block">
                                {formatInr(item.price)}
                              </p>
                              <p className="hidden text-center text-xs font-semibold text-gray-600 sm:block">
                                × {item.quantity}
                              </p>
                              <p className="text-right text-xs font-black text-gray-950">
                                {formatInr(Number(item.price) * item.quantity)}
                              </p>
                            </div>
                          ))}
                        </div>

                        {shopGroups.length > 1 && (
                          <div className="flex items-center justify-between bg-gray-50/70 px-4 py-2 text-xs">
                            <span className="font-semibold text-gray-500">{group.name} subtotal</span>
                            <span className="font-black text-gray-900">{formatInr(group.subtotal)}</span>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="rounded-2xl border border-gray-100 px-4 py-3 text-xs font-semibold text-gray-500">
                      Bazaario marketplace order ({order.item_count ?? 1} item
                      {(order.item_count ?? 1) > 1 ? 's' : ''})
                    </div>
                  )}
                </div>

                {/* 4. Totals + amount in words */}
                <div className="space-y-2">
                  <div className="flex justify-end">
                    <div className="w-full space-y-2 rounded-2xl border border-gray-100 bg-gray-50/60 p-4 sm:w-80">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-gray-500">Subtotal</span>
                        <span className="font-bold text-gray-800">{formatInr(order.subtotal)}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-gray-500">Delivery</span>
                        <span className="font-bold text-gray-800">
                          {Number(order.delivery_charge) > 0 ? formatInr(order.delivery_charge) : 'FREE'}
                        </span>
                      </div>
                      {Number(order.discount) > 0 && (
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-gray-500">
                            Coupon discount{order.coupon_code ? ` (${order.coupon_code})` : ''}
                          </span>
                          <span className="font-bold text-[#059669]">−{formatInr(order.discount)}</span>
                        </div>
                      )}
                      <div className="border-t border-dashed border-gray-200 pt-2" />
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-gray-950">
                          {stamp?.totalLabel || 'Total'}
                        </span>
                        <span className="text-lg font-black text-[#064e3b]">{formatInr(order.total)}</span>
                      </div>
                      <p className="text-right text-[10px] text-gray-400">
                        Inclusive of all applicable taxes (GST)
                      </p>
                    </div>
                  </div>
                  <p className="text-right text-[11px] text-gray-500 italic">
                    Amount in words: <span className="font-semibold text-gray-700">{amountInWords(Number(order.total ?? 0))}</span>
                  </p>
                </div>

                {/* 5. Footer */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#064e3b] px-5 py-4 text-white">
                  <div>
                    <p className="text-xs font-black">
                      Thank you for shopping with {seller?.name || 'us'}!
                    </p>
                    <p className="mt-0.5 text-[10px] text-emerald-100/80">
                      This is a computer-generated invoice and does not require a signature. Ordered
                      via Bazaario · bazaario.online
                    </p>
                  </div>
                  <p className="text-[10px] text-emerald-100/70">
                    Generated{' '}
                    {new Date().toLocaleString('en-IN', {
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
