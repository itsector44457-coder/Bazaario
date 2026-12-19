'use client';

import React from 'react';
import { ArrowLeft } from 'lucide-react';
import RegistrationImageUpload from './RegistrationImageUpload';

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
  identityReadOnly?: boolean;
  phoneReadOnly?: boolean;
  panCardFile?: File | null;
  aadhaarCardFile?: File | null;
  isUploadingPanCard?: boolean;
  isUploadingAadhaarCard?: boolean;
  isPanCardUploaded?: boolean;
  isAadhaarCardUploaded?: boolean;
  panCardUploadError?: string;
  aadhaarCardUploadError?: string;
  onPanCardSelect?: (file: File) => void;
  onAadhaarCardSelect?: (file: File) => void;
  onPanCardClear?: () => void;
  onAadhaarCardClear?: () => void;
  className?: string;
}

export default function Step2OwnerKYC({
  data,
  onChange,
  onNext,
  onBack,
  identityReadOnly = false,
  phoneReadOnly = false,
  panCardFile = null,
  aadhaarCardFile = null,
  isUploadingPanCard = false,
  isUploadingAadhaarCard = false,
  isPanCardUploaded = false,
  isAadhaarCardUploaded = false,
  panCardUploadError,
  aadhaarCardUploadError,
  onPanCardSelect,
  onAadhaarCardSelect,
  onPanCardClear,
  onAadhaarCardClear,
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
          Enter accurate owner details and upload clear document photos for admin review.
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
            readOnly={identityReadOnly}
            value={data.ownerName}
            onChange={(e) => onChange({ ownerName: e.target.value })}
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
              readOnly={identityReadOnly}
              value={data.email}
              onChange={(e) => onChange({ email: e.target.value })}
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
              readOnly={phoneReadOnly}
              value={data.phone}
              onChange={(e) => onChange({ phone: e.target.value })}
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

          {onPanCardSelect && (
            <RegistrationImageUpload
              label="PAN card photo"
              file={panCardFile}
              isUploading={isUploadingPanCard}
              isUploaded={isPanCardUploaded}
              error={panCardUploadError}
              onSelect={onPanCardSelect}
              onClear={onPanCardClear}
            />
          )}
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
          {onAadhaarCardSelect && (
            <RegistrationImageUpload
              label="Aadhaar card photo"
              file={aadhaarCardFile}
              isUploading={isUploadingAadhaarCard}
              isUploaded={isAadhaarCardUploaded}
              error={aadhaarCardUploadError}
              onSelect={onAadhaarCardSelect}
              onClear={onAadhaarCardClear}
            />
          )}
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

