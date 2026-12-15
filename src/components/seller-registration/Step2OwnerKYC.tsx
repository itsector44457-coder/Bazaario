'use client';

import React from 'react';
import { ArrowLeft } from 'lucide-react';

export interface OwnerKYCFormData {
  ownerName: string;
  email: string;
  phone: string;
  panNumber: string;
  aadhaarNumber: string;
  gstin: string;
}

interface Step2OwnerKYCProps {
  data: OwnerKYCFormData;
  onChange: (updates: Partial<OwnerKYCFormData>) => void;
  onNext: () => void;
  onBack: () => void;
  className?: string;
}

export default function Step2OwnerKYC({
  data,
  onChange,
  onNext,
  onBack,
  className = '',
}: Step2OwnerKYCProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNext();
  };

  return (
    <form onSubmit={handleSubmit} className={`space-y-6 select-none ${className}`}>
      {/* 1. Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-950 tracking-tight">
          Owner details & KYC verification
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Enter accurate owner details. Identity documents can be uploaded after shop creation.
        </p>
      </div>

      {/* 2. Fields */}
      <div className="space-y-4">
        {/* Owner Full Name */}
        <div>
          <label className="block text-xs font-bold text-gray-800 mb-1.5">
            Owner full name (as per PAN) *
          </label>
          <input
            type="text"
            required
            readOnly
            value={data.ownerName}
            placeholder="Name on your account"
            className="w-full text-xs sm:text-sm text-gray-900 border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/20 transition bg-white"
          />
        </div>

        {/* Email & Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Owner email *
            </label>
            <input
              type="email"
              required
              readOnly
              value={data.email}
              placeholder="Account email"
              className="w-full text-xs sm:text-sm text-gray-900 border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/20 transition bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Mobile number *
            </label>
            <input
              type="tel"
              required
              readOnly
              value={data.phone}
              placeholder="Phone on your account"
              className="w-full text-xs sm:text-sm text-gray-900 border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#059669] transition bg-white"
            />
          </div>
        </div>

        {/* PAN Card & Upload */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              PAN card number *
            </label>
            <input
              type="text"
              required
              maxLength={10}
              pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]"
              value={data.panNumber}
              onChange={(e) => onChange({ panNumber: e.target.value.toUpperCase() })}
              placeholder="Enter 10-character PAN"
              className="w-full text-xs sm:text-sm font-mono uppercase text-gray-900 border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#059669] transition bg-white"
            />
          </div>

          <div className="sm:col-span-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-xs text-gray-600">
            PAN and Aadhaar documents are not uploaded yet. Upload them from Seller Verification after this application is submitted.
          </div>
        </div>

        {/* Aadhaar Card & Upload */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Aadhaar number *
            </label>
            <input
              type="text"
              required
              inputMode="numeric"
              maxLength={12}
              pattern="[0-9]{12}"
              value={data.aadhaarNumber}
              onChange={(e) => onChange({ aadhaarNumber: e.target.value })}
              placeholder="Enter 12-digit Aadhaar"
              className="w-full text-xs sm:text-sm text-gray-900 border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#059669] transition bg-white"
            />
          </div>

        </div>

        {/* GSTIN (Optional) */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-gray-800">
              GSTIN (Goods and Services Tax ID)
            </label>
            <span className="text-[11px] text-gray-400 font-medium">Optional</span>
          </div>
          <input
            type="text"
            maxLength={15}
            pattern="[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z][Zz][0-9A-Za-z]"
            value={data.gstin}
            onChange={(e) => onChange({ gstin: e.target.value.toUpperCase() })}
            placeholder="Enter GSTIN if registered"
            className="w-full text-xs sm:text-sm font-mono uppercase text-gray-900 border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#059669] transition bg-white"
          />
        </div>
      </div>

      {/* 3. Bottom Navigation */}
      <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-gray-600 hover:text-gray-950 px-3 py-2 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
          <span>Back</span>
        </button>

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

