'use client';

import React, { useState } from 'react';
import { Clock, Check } from 'lucide-react';
import type { CouponOffer } from '@/lib/api/types';

interface ShopOffersViewProps {
  offers?: CouponOffer[];
}

export default function ShopOffersView({ offers: propOffers }: ShopOffersViewProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const offers =
    propOffers && propOffers.length > 0
      ? propOffers.map((o, i) => ({
          id: `offer-${i}`,
          code: o.code,
          title: o.title,
          discount:
            o.discount_type === 'percent' ? `Extra ${o.discount_value}% OFF` : `Flat ₹${o.discount_value} OFF`,
          desc: `Minimum order ₹${o.min_order}${o.max_discount ? ` · Max discount ₹${o.max_discount}` : ''}`,
          expiry: 'Active Now',
        }))
      : [
          {
            id: 'o-1',
            code: 'BAZAARIO10',
            title: 'Neighborhood Store Special',
            discount: 'Extra 10% OFF',
            desc: 'Applicable on orders above ₹499 up to ₹300.',
            expiry: 'Active Now',
          },
          {
            id: 'o-2',
            code: 'WELCOME100',
            title: 'Welcome Local Offer',
            discount: 'Flat ₹100 OFF',
            desc: 'Valid on orders above ₹999.',
            expiry: 'Active Now',
          },
        ];

  const handleCopy = (code: string) => {
    if (typeof window !== 'undefined') {
      void navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 1800);
    }
  };

  return (
    <div className="w-full space-y-4 select-none">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {offers.map((off) => (
          <div
            key={off.id}
            className="bg-white rounded-3xl border border-gray-100 p-5 space-y-3 shadow-2xs flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-[#059669] bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200/60">
                  {off.discount}
                </span>
                <span className="text-[11px] text-gray-400 font-medium flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {off.expiry}
                </span>
              </div>
              <h4 className="font-bold text-gray-950 text-base">{off.title}</h4>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">{off.desc}</p>
            </div>

            <div className="pt-3 border-t border-gray-50 flex items-center justify-between">
              <span className="font-mono font-bold text-xs bg-gray-100 px-3 py-1 rounded-lg text-gray-800">
                {off.code}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(off.code)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#059669] hover:underline cursor-pointer"
              >
                {copiedCode === off.code ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> Copied
                  </>
                ) : (
                  'Copy Code'
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
