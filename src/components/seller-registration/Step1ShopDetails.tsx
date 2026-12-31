'use client';

import React from 'react';
import { Check, Loader2, Lock, MapPin } from 'lucide-react';
import RegistrationImageUpload from './RegistrationImageUpload';
import { detectShopLocationByGPS } from '@/lib/location';
import { useCategories } from '@/lib/hooks/useCategories';
import { useShopStates, useStateCities } from '@/lib/hooks/useShops';
import type { Category } from '@/lib/api/types';

export interface ShopDetailsFormData {
  shopName: string;
  category: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  openTime: string;
  closeTime: string;
  hasDelivery: boolean;
  hasPickup: boolean;
  lat?: number | null;
  lng?: number | null;
}

interface Step1ShopDetailsProps {
  data: ShopDetailsFormData;
  onChange: (updates: Partial<ShopDetailsFormData>) => void;
  onNext: () => void;
  shopFrontFile?: File | null;
  isUploadingShopFront?: boolean;
  isShopFrontUploaded?: boolean;
  shopFrontUploadError?: string;
  onShopFrontSelect?: (file: File) => void;
  onShopFrontClear?: () => void;
  className?: string;
}

export default function Step1ShopDetails({
  data,
  onChange,
  onNext,
  shopFrontFile = null,
  isUploadingShopFront = false,
  isShopFrontUploaded = false,
  shopFrontUploadError,
  onShopFrontSelect,
  onShopFrontClear,
  className = '',
}: Step1ShopDetailsProps) {
  const [fulfillmentError, setFulfillmentError] = React.useState<string | null>(null);
  const { data: categories, isLoading: categoriesLoading } = useCategories();
  const categoryOptions: Category[] = categories ?? [];

  const [gpsBusy, setGpsBusy] = React.useState(false);
  const [gpsError, setGpsError] = React.useState<string | null>(null);

  // State picker drives city suggestions (City-List PDF via /shops/states/:state/cities).
  const [selectedState, setSelectedState] = React.useState('');
  const { data: stateOptions } = useShopStates();
  const { data: cityOptions } = useStateCities(selectedState || null);

  const handleGpsLocation = async () => {
    setGpsBusy(true);
    setGpsError(null);
    try {
      const loc = await detectShopLocationByGPS();
      onChange({
        lat: loc.lat,
        lng: loc.lng,
        ...(loc.city ? { city: loc.city } : {}),
        ...(loc.pincode ? { pincode: loc.pincode } : {}),
      });
      if (loc.stateName) setSelectedState(loc.stateName);
    } catch (err) {
      setGpsError(err instanceof Error ? err.message : 'Location nahi mil payi. Dobara try karo.');
    } finally {
      setGpsBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!data.hasDelivery && !data.hasPickup) {
      setFulfillmentError('Choose delivery, pickup, or both.');
      return;
    }
    onNext();
  };

  return (
    <form onSubmit={handleSubmit} className={`space-y-6 select-none ${className}`}>
      {/* 1. Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-950 tracking-tight">
          Tell us about your shop
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          This is what shoppers will see on your storefront.
        </p>
      </div>

      {/* 2. Fields */}
      <div className="space-y-4">
        {/* Shop Name */}
        <div>
          <label className="block text-xs font-bold text-gray-800 mb-1.5">
            Shop name *
          </label>
          <input
            type="text"
            required
            value={data.shopName}
            onChange={(e) => onChange({ shopName: e.target.value })}
            placeholder="Enter your shop name"
            className="w-full text-xs sm:text-sm text-gray-900 border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/20 transition bg-white"
          />
        </div>

        {onShopFrontSelect && (
          <RegistrationImageUpload
            label="Shop front photo"
            file={shopFrontFile}
            isUploading={isUploadingShopFront}
            isUploaded={isShopFrontUploaded}
            error={shopFrontUploadError}
            onSelect={onShopFrontSelect}
            onClear={onShopFrontClear}
          />
        )}

        {/* Primary Category & Shop Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Primary category *
            </label>
            <select
              required
              value={data.category}
              onChange={(e) => onChange({ category: e.target.value })}
              disabled={categoriesLoading}
              className="w-full text-xs sm:text-sm text-gray-900 border border-gray-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/20 transition bg-white cursor-pointer disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
            >
              <option value="" disabled>{categoriesLoading ? 'Loading categories…' : 'Choose a category'}</option>
              {categoryOptions.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Shop phone *
            </label>
            <input
              type="tel"
              required
              value={data.phone}
              onChange={(e) => onChange({ phone: e.target.value })}
              placeholder="Shop contact number"
              className="w-full text-xs sm:text-sm text-gray-900 border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/20 transition bg-white"
            />
          </div>
        </div>

        {/* Shop Address */}
        <div>
          <label className="block text-xs font-bold text-gray-800 mb-1.5">
            Shop address *
          </label>
          <input
            type="text"
            required
            value={data.address}
            onChange={(e) => onChange({ address: e.target.value })}
            placeholder="Street address and area"
            className="w-full text-xs sm:text-sm text-gray-900 border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/20 transition bg-white"
          />
        </div>

        {/* GPS location */}
        <div>
          <button
            type="button"
            onClick={handleGpsLocation}
            disabled={gpsBusy}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs sm:text-sm font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60"
          >
            {gpsBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
            {gpsBusy ? 'Location dhundh rahe hain...' : 'GPS se meri dukaan ki location lo'}
          </button>
          {data.lat != null && data.lng != null && (
            <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-emerald-600">
              <Check className="h-3.5 w-3.5" /> Location set ho gayi — buyers ko ab asal distance dikhega.
            </p>
          )}
          {gpsError && <p className="mt-1.5 text-xs font-semibold text-red-600">{gpsError}</p>}
        </div>

        {/* State picker (drives city suggestions) */}
        <div>
          <label className="block text-xs font-bold text-gray-800 mb-1.5">
            State
          </label>
          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="w-full text-xs sm:text-sm text-gray-900 border border-gray-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/20 transition bg-white cursor-pointer"
          >
            <option value="">State chuno (city suggestions ke liye)</option>
            {(stateOptions ?? []).map((s) => (
              <option key={s.state} value={s.state}>
                {s.state}
              </option>
            ))}
          </select>
          <p className="mt-1 text-[11px] text-gray-400">
            Pehle state chuno — city me usi state ki list aayegi. GPS button se state aur city auto-fill hote hain.
          </p>
        </div>

        {/* City & Pincode */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              City *
            </label>
            <input
              type="text"
              required
              value={data.city}
              list="shop-city-options"
              onChange={(e) => onChange({ city: e.target.value })}
              placeholder="Mumbai"
              className="w-full text-xs sm:text-sm text-gray-900 border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/20 transition bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Pincode *
            </label>
            <input
              type="text"
              required
              inputMode="numeric"
              maxLength={6}
              pattern="[0-9]{6}"
              value={data.pincode}
              onChange={(e) => onChange({ pincode: e.target.value })}
              placeholder="400053"
              className="w-full text-xs sm:text-sm text-gray-900 border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/20 transition bg-white"
            />
          </div>
        </div>

        <datalist id="shop-city-options">
          {(cityOptions ?? []).map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>

        {/* Opening Hours & Fulfilment Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Opening hours
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="time"
                required
                value={data.openTime}
                onChange={(e) => onChange({ openTime: e.target.value })}
                className="w-full text-xs text-gray-900 border border-gray-200 rounded-xl px-3 py-2.5 text-center outline-none focus:border-[#059669] transition bg-white"
              />
              <input
                type="time"
                required
                value={data.closeTime}
                onChange={(e) => onChange({ closeTime: e.target.value })}
                className="w-full text-xs text-gray-900 border border-gray-200 rounded-xl px-3 py-2.5 text-center outline-none focus:border-[#059669] transition bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Fulfilment options
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onChange({ hasDelivery: !data.hasDelivery });
                  setFulfillmentError(null);
                }}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  data.hasDelivery
                    ? 'border-2 border-[#059669] bg-emerald-50/50 text-[#064e3b]'
                    : 'border-gray-200 bg-white text-gray-500'
                }`}
              >
                <div
                  className={`w-3.5 h-3.5 rounded-sm flex items-center justify-center ${
                    data.hasDelivery ? 'bg-[#059669] text-white' : 'border border-gray-300'
                  }`}
                >
                  {data.hasDelivery && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>
                <span>Delivery</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onChange({ hasPickup: !data.hasPickup });
                  setFulfillmentError(null);
                }}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  data.hasPickup
                    ? 'border-2 border-[#059669] bg-emerald-50/50 text-[#064e3b]'
                    : 'border-gray-200 bg-white text-gray-500'
                }`}
              >
                <div
                  className={`w-3.5 h-3.5 rounded-sm flex items-center justify-center ${
                    data.hasPickup ? 'bg-[#059669] text-white' : 'border border-gray-300'
                  }`}
                >
                  {data.hasPickup && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>

                <span>Pickup</span>
              </button>
            </div>
            {fulfillmentError && (
              <p role="alert" className="mt-2 text-[11px] font-semibold text-rose-700">
                {fulfillmentError}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 3. Bottom Auto-Save & Submit CTA */}
      <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 text-xs text-gray-400 font-medium">
          <Lock className="w-3.5 h-3.5" />
          <span>Details are submitted securely for review.</span>
        </div>

        <button
          type="submit"
          className="bg-[#059669] hover:bg-[#047857] active:scale-98 text-white text-xs sm:text-sm font-bold py-3 px-6 rounded-xl shadow-xs transition cursor-pointer flex items-center gap-1.5"
        >
          <span>Save & continue</span>
          <span>→</span>
        </button>
      </div>
    </form>
  );
}

