'use client';

import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import RegistrationImageUpload from './RegistrationImageUpload';

export interface BankDetailsFormData {
  accountNumber: string;
  confirmAccountNumber: string;
  ifscCode: string;
}

interface Step3BankDetailsProps {
  data: BankDetailsFormData;
  onChange: (updates: Partial<BankDetailsFormData>) => void;
  onNext: () => void;
  onBack: () => void;
  bankProofFile?: File | null;
  isUploadingBankProof?: boolean;
  isBankProofUploaded?: boolean;
  bankProofUploadError?: string;
  onBankProofSelect?: (file: File) => void;
  onBankProofClear?: () => void;
  className?: string;
}

export default function Step3BankDetails({
  data,
  onChange,
  onNext,
  onBack,
  bankProofFile = null,
  isUploadingBankProof = false,
  isBankProofUploaded = false,
  bankProofUploadError,
  onBankProofSelect,
  onBankProofClear,
  className = '',
}: Step3BankDetailsProps) {
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (data.accountNumber !== data.confirmAccountNumber) {
      setFormError('Account numbers do not match.');
      return;
    }
    setFormError(null);
    onNext();
  };

  return (
    <form onSubmit={handleSubmit} className={`space-y-6 select-none ${className}`}>
      {/* 1. Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-950 tracking-tight">
          Payout account details
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Add the account number and IFSC to your application. Payout processing requires separate verification.
        </p>
      </div>

      {/* 2. Fields */}
      <div className="space-y-4">
        {/* Account Number & Confirm */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Bank account number *
            </label>
            <input
              type="password"
              required
              inputMode="numeric"
              maxLength={30}
              pattern="[0-9]{6,30}"
              value={data.accountNumber}
              onChange={(e) => onChange({ accountNumber: e.target.value })}
              placeholder="Enter bank account number"
              className="w-full text-xs sm:text-sm font-mono text-gray-900 border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#059669] transition bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Re-enter account number *
            </label>
            <input
              type="password"
              required
              inputMode="numeric"
              maxLength={30}
              pattern="[0-9]{6,30}"
              value={data.confirmAccountNumber}
              onChange={(e) => onChange({ confirmAccountNumber: e.target.value })}
              placeholder="Re-enter bank account number"
              className="w-full text-xs sm:text-sm font-mono text-gray-900 border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#059669] transition bg-white"
            />
          </div>
        </div>

        {/* IFSC Code */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              IFSC code *
            </label>
            <input
              type="text"
              required
              maxLength={11}
              pattern="[A-Za-z]{4}0[A-Za-z0-9]{6}"
              value={data.ifscCode}
              onChange={(e) => onChange({ ifscCode: e.target.value.toUpperCase() })}
              placeholder="Enter IFSC code"
              className="w-full text-xs sm:text-sm font-mono uppercase text-gray-900 border border-gray-200 rounded-xl px-4 py-2.5 outline-none focus:border-[#059669] transition bg-white"
            />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-xs text-gray-600">
          Bank account verification and payout setup are not completed by this application step.
        </div>
        {onBankProofSelect && (
          <RegistrationImageUpload
            label="Bank passbook or cancelled cheque photo (optional)"
            file={bankProofFile}
            isUploading={isUploadingBankProof}
            isUploaded={isBankProofUploaded}
            error={bankProofUploadError}
            onSelect={onBankProofSelect}
            onClear={onBankProofClear}
          />
        )}
      </div>

      {formError && <p role="alert" className="text-xs font-semibold text-rose-700">{formError}</p>}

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

