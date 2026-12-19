'use client';

import React, { useState } from 'react';

export type ProductTab = 'description' | 'specifications' | 'shipping';

interface ProductDetailsTabsProps {
  description?: string;
  brand?: string;
  specs?: Record<string, string>;
  features?: string[];
  shopName?: string;
  shopAddress?: string;
  deliveryEta?: string;
  className?: string;
}

export default function ProductDetailsTabs({
  description,
  brand,
  specs,
  features,
  shopName,
  shopAddress,
  deliveryEta,
  className = '',
}: ProductDetailsTabsProps) {
  const [activeTab, setActiveTab] = useState<ProductTab>('description');

  const providedSpecs = specs && Object.keys(specs).length > 0 ? specs : undefined;
  const specEntries = Object.entries(
    providedSpecs ?? {
      ...(brand ? { Brand: brand } : {}),
      ...(deliveryEta ? { Delivery: deliveryEta } : {}),
    }
  );
  const sellerRef = shopName || 'the seller';

  return (
    <div
      className={`w-full bg-white rounded-3xl border border-gray-100 p-6 space-y-5 shadow-2xs select-none ${className}`}
    >
      <div className="flex items-center gap-6 border-b border-gray-100 overflow-x-auto scrollbar-none">
        {(['description', 'specifications', 'shipping'] as ProductTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`pb-3 text-xs sm:text-sm font-bold transition cursor-pointer relative capitalize whitespace-nowrap ${
              activeTab === tab
                ? 'text-gray-900 border-b-2 border-emerald-600'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            {tab === 'shipping' ? 'Shipping & Returns' : tab}
          </button>
        ))}
      </div>

      {activeTab === 'description' && (
        <div className="space-y-5">
          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed font-normal">
            {description || 'The seller has not added a description for this product yet.'}
          </p>

          {features && features.length > 0 && (
            <ul className="space-y-1.5 text-xs text-gray-700 list-disc pl-4">
              {features.map((f, idx) => (
                <li key={idx}>{f}</li>
              ))}
            </ul>
          )}

          {specEntries.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-8 text-xs sm:text-sm pt-2">
              {specEntries.slice(0, 6).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500 font-medium">{k}</span>
                  <span className="text-gray-900 font-bold">{v}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'specifications' && (
        <div className="space-y-3 text-xs sm:text-sm">
          {specEntries.length === 0 ? (
            <p className="text-xs text-gray-500">
              The seller has not published detailed specifications for this product yet.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-y-2.5 text-gray-700">
              {specEntries.map(([k, v]) => (
                <React.Fragment key={k}>
                  <span className="text-gray-500 font-medium">{k}</span>
                  <span className="font-semibold text-gray-900">{v}</span>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'shipping' && (
        <div className="space-y-3 text-xs sm:text-sm text-gray-600 leading-relaxed">
          <p>
            <strong className="text-gray-900">Hyperlocal Delivery:</strong> Delivered directly from{' '}
            {sellerRef}
            {shopAddress ? ` (${shopAddress})` : ''}
            {deliveryEta ? ` within ${deliveryEta}` : ''}.
          </p>
          <p>
            <strong className="text-gray-900">Self Pickup:</strong> Reserve online and collect from the
            store counter with zero delivery fee.
          </p>
          <p>
            <strong className="text-gray-900">Local Exchange:</strong> Return or replacement is handled
            directly with {sellerRef}.
          </p>
        </div>
      )}
    </div>
  );
}
