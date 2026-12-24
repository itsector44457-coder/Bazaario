'use client';

import React from 'react';
import { CreditCard } from 'lucide-react';

// COD is disabled — only online payment supported
export type PaymentMethod = 'online';

interface PaymentMethodSectionProps {
  selectedMethod: PaymentMethod;
  onSelectMethod: (m: PaymentMethod) => void;
}

export default function PaymentMethodSection({}: PaymentMethodSectionProps) {
  return (
    <section className="bg-white rounded-2xl border border-gray-100 p-6 shadow-2xs">
      {/* Header */}
      <div className="flex items-center gap-2.5 mb-5">
        <span className="w-6 h-6 rounded-full bg-[#064e3b] text-white text-xs font-bold flex items-center justify-center">
          2
        </span>
        <h2 className="text-base font-bold text-gray-900 tracking-tight">Payment method</h2>
      </div>

      <div className="flex items-center gap-3 p-4 rounded-2xl border-2 border-[#059669] bg-emerald-50/40">
        <div className="w-9 h-9 rounded-xl bg-[#059669] flex items-center justify-center text-white shrink-0">
          <CreditCard className="w-4.5 h-4.5" />
        </div>
        <div>
          <p className="text-sm font-bold text-gray-900">Online payment</p>
          <p className="text-xs text-gray-500 mt-0.5">
            Pay securely via UPI, card, or net banking through Razorpay
          </p>
        </div>
      </div>
    </section>
  );
}
