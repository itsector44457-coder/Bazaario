'use client';

import React from 'react';
import {
  Banknote,
  CreditCard,
} from 'lucide-react';

export type PaymentMethod = 'online' | 'cod';

interface PaymentMethodSectionProps {
  selectedMethod: PaymentMethod;
  onSelectMethod: (m: PaymentMethod) => void;
}

const METHODS: { id: PaymentMethod; label: string; icon: React.ReactNode }[] = [
  {
    id: 'online',
    label: 'Online payment',
    icon: <CreditCard className="w-4 h-4" />,
  },
  {
    id: 'cod',
    label: 'Cash on delivery',
    icon: <Banknote className="w-4 h-4" />,
  },
];

function OnlinePaymentPanel() {
  return (
    <div className="flex-1 p-5 sm:p-6 flex flex-col justify-center">
      <h3 className="text-sm font-bold text-gray-900 mb-2">Secure online payment</h3>
      <p className="text-xs leading-relaxed text-gray-500">
        Continue to Razorpay to pay with UPI, card, or net banking. Payment details are entered securely with the payment provider.
      </p>
    </div>
  );
}

function CODPanel() {
  return (
    <div className="flex-1 p-5 sm:p-6 flex flex-col justify-center text-xs">
      <h3 className="text-sm font-bold text-gray-900 mb-1">Cash on Delivery</h3>
      <p className="text-gray-500 mb-2">Pay in cash when your order is delivered.</p>
      <div className="bg-amber-50 text-amber-800 border border-amber-200/60 rounded-xl p-3 font-medium">
        Please keep exact cash ready to minimize contact.
      </div>
    </div>
  );
}

export default function PaymentMethodSection({
  selectedMethod,
  onSelectMethod,
}: PaymentMethodSectionProps) {
  return (
    <section className="bg-white rounded-2xl border border-gray-100 p-6 shadow-2xs">
      {/* Header */}
      <div className="flex items-center gap-2.5 mb-5">
        <span className="w-6 h-6 rounded-full bg-[#064e3b] text-white text-xs font-bold flex items-center justify-center">
          2
        </span>
        <h2 className="text-base font-bold text-gray-900 tracking-tight">Payment method</h2>
      </div>

      {/* Grid: Left tabs + Right panel */}
      <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-4 items-stretch border border-gray-100 rounded-2xl overflow-hidden bg-white">
        {/* Method tab list */}
        <div className="p-3 bg-gray-50/50 flex flex-col gap-2 border-b md:border-b-0 md:border-r border-gray-100">
          {METHODS.map((m) => {
            const isActive = m.id === selectedMethod;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMethod(m.id)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                  isActive
                    ? 'border-2 border-[#059669] bg-white text-gray-900 shadow-2xs'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={isActive ? 'text-[#059669]' : 'text-gray-400'}>
                    {m.icon}
                  </span>
                  <span>{m.label}</span>
                </div>

              </button>
            );
          })}
        </div>

        {/* Selected Method Panel */}
        <div className="min-h-[220px] flex">
          {selectedMethod === 'online' && <OnlinePaymentPanel />}
          {selectedMethod === 'cod' && <CODPanel />}
        </div>
      </div>
    </section>
  );
}
