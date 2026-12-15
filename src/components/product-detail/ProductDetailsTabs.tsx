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
  description = 'Immerse yourself in rich, balanced sound with active noise cancellation, plush memory-foam cushions, long battery life, and fast charging built for daily comfort.',
  brand = 'Bazaario Verified',
  specs,
  features,
  shopName = 'Sharma Electronics',
  shopAddress = 'Lokhandwala, Andheri West, Mumbai',
  deliveryEta = '30-45 mins',
  className = '',
}: ProductDetailsTabsProps) {
  const [activeTab, setActiveTab] = useState<ProductTab>('description');

  const specEntries = Object.entries(
    specs && Object.keys(specs).length > 0
      ? specs
      : {
          Brand: brand,
          Availability: 'In Local Store Stock',
          Delivery: deliveryEta,
          Warranty: 'Store & Manufacturer Covered',
        }
  );

  return (
    <div
      className={`w-full bg-white rounded-3xl border border-gray-100 p-6 space-y-5 shadow-2xs select-none ${className}`}
    >
      <div className="flex items-center gap-6 border-b border-gray-100">
        {(['description', 'specifications', 'shipping'] as ProductTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`pb-3 text-xs sm:text-sm font-bold transition cursor-pointer relative capitalize ${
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
          <p className="text-xs sm:text-sm text-gray-600 leading-relaxed font-normal">{description}</p>

          {features && features.length > 0 && (
            <ul className="space-y-1.5 text-xs text-gray-700 list-disc pl-4">
              {features.map((f, idx) => (
                <li key={idx}>{f}</li>
              ))}
            </ul>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-8 text-xs sm:text-sm pt-2">
            {specEntries.slice(0, 6).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between border-b border-gray-50 pb-2">
                <span className="text-gray-500 font-medium">{k}</span>
                <span className="text-gray-900 font-bold">{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'specifications' && (
        <div className="space-y-3 text-xs sm:text-sm">
          <div className="grid grid-cols-2 gap-y-2.5 text-gray-700">
            <span className="text-gray-500 font-medium">Brand</span>
            <span className="font-semibold text-gray-900">{brand}</span>
            {specEntries.map(([k, v]) => (
              <React.Fragment key={k}>
                <span className="text-gray-500 font-medium">{k}</span>
                <span className="font-semibold text-gray-900">{v}</span>
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'shipping' && (
        <div className="space-y-3 text-xs sm:text-sm text-gray-600 leading-relaxed">
          <p>
            <strong className="text-gray-900">Hyperlocal Delivery:</strong> Delivered directly from{' '}
            {shopName} ({shopAddress}) via local delivery partner within {deliveryEta}.
          </p>
          <p>
            <strong className="text-gray-900">Self Pickup:</strong> Reserve online and collect from the store counter with zero delivery fee.
          </p>
          <p>
            <strong className="text-gray-900">7-Day Local Exchange:</strong> Easy return or replacement directly with {shopName}.
          </p>
        </div>
      )}
    </div>
  );
}
