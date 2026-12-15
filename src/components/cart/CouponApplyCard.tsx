'use client';

import React from 'react';
import { Check } from 'lucide-react';

interface CouponApplyCardProps {
  couponCode: string;
  isApplied: boolean;
  disabled?: boolean;
  onCouponCodeChange: (code: string) => void;
  onApplyCoupon?: (code: string) => void;
  onRemoveCoupon?: () => void;
  className?: string;
}

export default function CouponApplyCard({
  couponCode,
  isApplied,
  disabled = false,
  onCouponCodeChange,
  onApplyCoupon,
  onRemoveCoupon,
  className = '',
}: CouponApplyCardProps) {
  const handleToggle = () => {
    if (isApplied) {
      onRemoveCoupon?.();
    } else {
      if (!couponCode.trim()) return;
      onApplyCoupon?.(couponCode.trim());
    }
  };

  return (
    <div
      className={`w-full bg-white rounded-3xl border border-gray-100 p-4 sm:p-5 space-y-2.5 shadow-2xs select-none ${className}`}
    >
      <h3 className="font-bold text-gray-900 text-xs">Apply coupon</h3>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={couponCode}
          onChange={(e) => {
            onCouponCodeChange(e.target.value.toUpperCase());
          }}
          placeholder="Enter coupon code"
          disabled={disabled}
          className="flex-1 bg-white border border-gray-200 rounded-xl px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500 shadow-2xs"
        />

        <button
          type="button"
          onClick={handleToggle}
          disabled={disabled || (!isApplied && !couponCode.trim())}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer flex items-center gap-1 disabled:cursor-not-allowed disabled:opacity-50 ${
            isApplied
              ? 'bg-[#e6f4ea] text-[#059669] border border-emerald-200/60'
              : 'bg-[#059669] text-white hover:bg-[#047857]'
          }`}
        >
          {isApplied ? (
            <>
              <span>Applied</span>
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </>
          ) : (
            <span>Apply</span>
          )}
        </button>
      </div>
    </div>
  );
}

