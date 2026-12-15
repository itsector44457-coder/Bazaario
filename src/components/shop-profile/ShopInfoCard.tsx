
'use client';

import React from 'react';
import {
  Store,
  Clock3,
  Truck,
  CreditCard,
  FileText,
  Copy,
  Check,
} from 'lucide-react';
import { useState } from 'react';

interface ShopInfoCardProps {
  monSatTimings?: string;
  sundayTimings?: string;
  deliveryRadius?: string;
  paymentMethods?: string;
  gstin?: string;
  className?: string;
}

export default function ShopInfoCard({
  monSatTimings = '10 AM – 9:30 PM',
  sundayTimings = '11 AM – 6 PM',
  deliveryRadius = '6 km',
  paymentMethods = 'UPI, Card, COD',
  gstin = '27AAB...125',
  className = '',
}: ShopInfoCardProps) {
  const [copied, setCopied] = useState(false);

  const copyGSTIN = async () => {
    if (!gstin || gstin.includes('...')) return;

    try {
      await navigator.clipboard.writeText(gstin);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const infoItems = [
    {
      label: 'Mon - Sat',
      value: monSatTimings,
      icon: Clock3,
    },
    {
      label: 'Sunday',
      value: sundayTimings,
      icon: Clock3,
    },
    {
      label: 'Delivery radius',
      value: deliveryRadius,
      icon: Truck,
    },
    {
      label: 'Payments',
      value: paymentMethods,
      icon: CreditCard,
    },
  ];

  return (
    <section
      className={`w-full overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm ${className}`}
      aria-labelledby="shop-info-heading"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5">
        <div>
          <h3
            id="shop-info-heading"
            className="text-sm font-bold tracking-tight text-gray-950"
          >
            Shop information
          </h3>
          <p className="mt-1 text-xs text-gray-500">
            Store details and services
          </p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <Store className="h-5 w-5" strokeWidth={2} />
        </div>
      </div>

      {/* Store Highlight */}
      <div className="mx-5 mt-5 flex items-center gap-3 rounded-2xl border border-emerald-100 bg-gradient-to-r from-emerald-50 to-green-50 p-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-200">
          <Store className="h-5 w-5" />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-bold text-gray-900">
            Local Store
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            Your neighbourhood shopping destination
          </p>
        </div>
      </div>

      {/* Information */}
      <div className="px-5 py-5">
        <div className="space-y-4">
          {infoItems.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-gray-500">
                    <Icon className="h-4 w-4" strokeWidth={1.8} />
                  </div>

                  <span className="text-xs font-medium text-gray-500">
                    {item.label}
                  </span>
                </div>

                <span className="text-right text-xs font-semibold text-gray-900">
                  {item.value}
                </span>
              </div>
            );
          })}
        </div>

        {/* Divider */}
        <div className="my-4 border-t border-dashed border-gray-200" />

        {/* GSTIN */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-gray-500">
              <FileText className="h-4 w-4" strokeWidth={1.8} />
            </div>

            <div>
              <p className="text-xs font-medium text-gray-500">
                GSTIN
              </p>
              <p className="mt-0.5 font-mono text-[11px] font-semibold text-gray-900">
                {gstin}
              </p>
            </div>
          </div>

          {gstin && !gstin.includes('...') && (
            <button
              type="button"
              onClick={copyGSTIN}
              aria-label={copied ? 'GSTIN copied' : 'Copy GSTIN'}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-gray-100 text-gray-500 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-600"
            >
              {copied ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-100 bg-gray-50/70 px-5 py-3">
        <p className="text-center text-[11px] font-medium text-gray-400">
          Store information provided by the seller
        </p>
      </div>
    </section>
  );
}
