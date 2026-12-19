'use client';

import React, { useState } from 'react';
import { Tag } from 'lucide-react';

interface ProductOffersCardProps {
  offers?: { id: string; text: string; code?: string }[];
  className?: string;
}

export default function ProductOffersCard({
  offers = [],
  className = '',
}: ProductOffersCardProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  if (offers.length === 0) return null;

  const handleCopyCode = (code: string) => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    }
  };

  return (
    <div
      className={`w-full bg-[#fffbeb] border border-amber-200/80 rounded-3xl p-4 sm:p-5 space-y-2.5 select-none ${className}`}
    >
      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
        <Tag className="w-3.5 h-3.5 text-amber-700" />
        <span>Offers from this shop</span>
      </div>

      <div className="space-y-2 text-xs text-amber-900/90 leading-relaxed font-medium">
        {offers.map((offer) => (
          <div key={offer.id} className="flex items-start gap-1.5">
            <span className="text-amber-600 font-bold">•</span>
            <div className="flex-1">
              <span>{offer.text}</span>
              {offer.code && (
                <button
                  type="button"
                  onClick={() => handleCopyCode(offer.code!)}
                  className="ml-1.5 font-bold text-emerald-800 underline hover:text-emerald-950 cursor-pointer"
                >
                  {copiedCode === offer.code ? 'Copied!' : 'Copy code'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
