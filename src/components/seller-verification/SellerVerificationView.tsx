'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Hourglass,
  Check,
  Search,
  Shield,
  Rocket,
  AlertTriangle,
  Percent,
  Headphones,
  ChevronRight,
  Plus,
} from 'lucide-react';
import Logo from '@/components/navbar/Logo';
import { useSellerSettings } from '@/lib/hooks/useSeller';
import { useAuthStore } from '@/lib/store/authStore';
import { uploadVerification } from '@/lib/api/seller';
import type { SellerApplicationDocumentType } from '@/lib/api/auth';

interface SellerVerificationViewProps {
  shopName?: string;
  applicationId?: string;
  submittedTime?: string;
  expectedDate?: string;
  ownerName?: string;
  showSubmissionThanks?: boolean;
  documentsNeedUpload?: boolean;
  className?: string;
}

export default function SellerVerificationView({
  shopName = 'Your shop',
  applicationId = 'Pending',
  submittedTime = 'Not available',
  expectedDate = 'Pending',
  ownerName = 'Seller',
  showSubmissionThanks = false,
  documentsNeedUpload = false,
  className = '',
}: SellerVerificationViewProps) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authUser = useAuthStore((s) => s.user);
  const { data: sellerShop } = useSellerSettings();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedDocumentType, setSelectedDocumentType] =
    useState<SellerApplicationDocumentType>('shop_front');

  const displayShopName = sellerShop?.name || shopName;
  const displayOwnerName = authUser?.name || sellerShop?.owner_name || ownerName;
  const displayAppId = sellerShop?.id
    ? `#APP-${sellerShop.id.slice(0, 6).toUpperCase()}`
    : applicationId;
  const displaySubmitted = sellerShop?.created_at
    ? new Date(sellerShop.created_at).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : submittedTime;
  const shopStatus = sellerShop?.status ?? 'pending';
  const isApproved = shopStatus === 'approved';
  const isRejected = shopStatus === 'rejected' || shopStatus === 'suspended';

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    if (!isAuthenticated) {
      setUploadStatus('Sign in as a seller before uploading verification images.');
      return;
    }
    setIsUploading(true);
    setUploadStatus(null);
    try {
      await uploadVerification(selectedDocumentType, file);
      setUploadStatus('Document uploaded for verification.');
    } catch (err) {
      setUploadStatus(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className={`space-y-5 select-none ${className}`}>
      {/* 1. Top Header */}
      <header className="bg-white border-b border-gray-100 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-4 mb-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Logo />
            <span className="bg-[#fef3c7] text-[#92400e] text-[11px] font-extrabold px-2.5 py-0.5 rounded-md border border-amber-200/60">
              for Business
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold text-gray-900 hidden sm:inline">
              {displayOwnerName}
            </span>
            <div className="w-8 h-8 rounded-full overflow-hidden relative border border-gray-200 bg-emerald-50 flex items-center justify-center text-xs font-black text-[#064e3b]">
              {authUser?.avatar_url ? (
                <Image
                  src={authUser.avatar_url}
                  alt={displayOwnerName}
                  fill
                  className="object-cover"
                />
              ) : (
                displayOwnerName.slice(0, 1).toUpperCase()
              )}
            </div>
          </div>
        </div>
      </header>

      {showSubmissionThanks && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"
        >
          <Check className="mt-0.5 h-5 w-5 shrink-0 stroke-[3] text-emerald-700" />
          <div>
            <h2 className="text-sm font-extrabold">
              Thank you! Your seller application has been submitted.
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-emerald-800">
              {displayShopName} is now under review. We&apos;ll notify you when verification is complete.
            </p>
          </div>
        </div>
      )}
      {documentsNeedUpload && (
        <div
          role="status"
          className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-900"
        >
          Your application was submitted, but one or more images could not be uploaded. You can retry below.
        </div>
      )}

      {/* 2. Top Hero Banner: Application Under Review */}
      <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        {/* Left: Hourglass & Status Description */}
        <div className="flex items-start gap-4 sm:gap-5">
          <div
            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center shrink-0 border shadow-2xs ${
              isApproved
                ? 'bg-emerald-50 text-[#059669] border-emerald-200'
                : isRejected
                  ? 'bg-red-50 text-red-600 border-red-200'
                  : 'bg-[#fef3c7] text-[#b45309] border-amber-200/60'
            }`}
          >
            {isApproved ? (
              <Check className="w-7 h-7 stroke-[2.5]" />
            ) : (
              <Hourglass className="w-7 h-7 stroke-[2]" />
            )}
          </div>

          <div className="space-y-1.5">
            <div
              className={`inline-block border text-[10px] font-extrabold px-2.5 py-0.5 rounded-md ${
                isApproved
                  ? 'bg-emerald-50 border-emerald-200 text-[#059669]'
                  : isRejected
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : 'bg-amber-50 border-amber-200/80 text-amber-800'
              }`}
            >
              {isApproved ? 'APPROVED & LIVE' : isRejected ? 'ACTION REQUIRED' : 'UNDER REVIEW'}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-950 tracking-tight">
              {isApproved
                ? 'Your shop is approved and live on Bazaario!'
                : isRejected
                  ? 'Your shop application needs updates'
                  : 'Your shop application is being verified'}
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 max-w-xl leading-relaxed">
              {isApproved ? (
                <>
                  Congratulations! <span className="font-semibold text-gray-700">{displayShopName}</span> is live for nearby shoppers.
                </>
              ) : (
                <>
                  Our team is checking <span className="font-semibold text-gray-700">{displayShopName}&apos;s</span> documents. You&apos;ll get an SMS & email once approved — usually within 24–48 hours.
                </>
              )}
            </p>
          </div>
        </div>

        {/* Right: Metadata 3 Rows */}
        <div className="bg-[#f8faf9] border border-gray-100 rounded-2xl p-4 sm:p-5 shrink-0 min-w-[200px] space-y-2 text-xs">
          <div className="flex items-center justify-between gap-4">
            <span className="text-gray-400">Application</span>
            <span className="font-bold text-gray-900">{displayAppId}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-gray-400">Submitted</span>
            <span className="font-bold text-gray-900">{displaySubmitted}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-gray-400">{isApproved ? 'Status' : 'Expected by'}</span>
            <span className="font-bold text-gray-900">{isApproved ? 'Active' : expectedDate}</span>
          </div>
        </div>
      </div>

      {/* Approved CTA — re-login with temporary password then set a new one */}
      {isApproved && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#059669] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-emerald-950">
                Your shop is approved — activate your account
              </h3>
              <p className="text-[11px] text-emerald-800/80 mt-0.5 leading-relaxed">
                For your security, sign in again with the <span className="font-semibold">temporary password</span> from your approval email. You&apos;ll be asked to set a new password right away.
              </p>
            </div>
          </div>
          <Link
            href="/login?role=seller"
            className="inline-flex items-center justify-center gap-1.5 shrink-0 self-start sm:self-center bg-[#059669] hover:bg-[#047857] text-white text-xs font-extrabold py-2.5 px-4 rounded-xl shadow-xs transition"
          >
            Sign in to continue <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* 3. Lower Two-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left Column: Progress Stepper, Missing Photo Alert, Status Badges */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-xs space-y-6">
          <h2 className="text-base font-extrabold text-gray-950 tracking-tight">
            Verification progress
          </h2>

          {/* 4-Step Stepper */}
          <div className="grid grid-cols-4 gap-2 text-center relative">
            {/* Step 1: Submitted */}
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-[#059669] text-white flex items-center justify-center shadow-xs mb-2">
                <Check className="w-4 h-4 stroke-[3]" />
              </div>
              <span className="text-xs font-bold text-gray-900">Submitted</span>
              <span className="text-[10px] text-gray-400 mt-0.5">{displaySubmitted}</span>
            </div>

            {/* Step 2: Document check (Active) */}
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-[#f59e0b] text-white flex items-center justify-center shadow-xs mb-2">
                <Search className="w-4 h-4 stroke-[2.5]" />
              </div>
              <span className="text-xs font-bold text-[#b45309]">Document check</span>
              <span className="text-[10px] text-amber-600 font-medium mt-0.5">In progress</span>
            </div>

            {/* Step 3: Admin approval */}
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mb-2">
                <Shield className="w-4 h-4 stroke-[2]" />
              </div>
              <span className="text-xs font-medium text-gray-400">Admin approval</span>
              <span className="text-[10px] text-gray-400 mt-0.5">Pending</span>
            </div>

            {/* Step 4: Shop goes live */}
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mb-2">
                <Rocket className="w-4 h-4 stroke-[2]" />
              </div>
              <span className="text-xs font-medium text-gray-400">Shop goes live</span>
              <span className="text-[10px] text-gray-400 mt-0.5">Start selling</span>
            </div>
          </div>

          {/* Action Needed Alert Card */}
          <div className="bg-[#fef2f2] border border-[#fecaca] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-red-950">
                  Upload documents for review
                </h3>
                <p className="text-[11px] text-red-800/80 mt-0.5">
                  Upload a shop photo, PAN/Aadhaar image, or bank proof to help the admin review your application.
                </p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <select
                value={selectedDocumentType}
                onChange={(event) =>
                  setSelectedDocumentType(event.target.value as SellerApplicationDocumentType)
                }
                className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-semibold text-gray-800"
                aria-label="Document type"
              >
                <option value="shop_front">Shop front photo</option>
                <option value="pan_card">PAN card photo</option>
                <option value="aadhaar_card">Aadhaar card photo</option>
                <option value="bank_proof">Bank proof</option>
              </select>
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="bg-[#dc2626] hover:bg-[#b91c1c] active:scale-98 disabled:opacity-60 text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-xs transition cursor-pointer shrink-0 self-start sm:self-center"
            >
              {isUploading ? 'Uploading...' : 'Upload selected'}
            </button>
            </div>
          </div>
          {uploadStatus && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-xl">
              {uploadStatus}
            </div>
          )}

          {/* 3 Status verification chips */}
          <div className="flex items-center gap-2.5 flex-wrap pt-1">
            <span className="bg-[#e6f4ea] text-[#059669] border border-emerald-200/60 rounded-xl px-3 py-1.5 text-xs font-bold flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              PAN verified
            </span>

            <span className="bg-[#e6f4ea] text-[#059669] border border-emerald-200/60 rounded-xl px-3 py-1.5 text-xs font-bold flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              Bank account verified
            </span>

            <span className="bg-amber-50 text-amber-800 border border-amber-200/80 rounded-xl px-3 py-1.5 text-xs font-bold flex items-center gap-1.5">
              <Hourglass className="w-3.5 h-3.5 stroke-[2]" />
              Aadhaar under review
            </span>
          </div>
        </div>

        {/* Right Column: While you wait, Help & Preview */}
        <div className="lg:col-span-4 space-y-4">
          {/* Card 1: While You Wait - Add First Product */}
          <div className="bg-[#064e3b] text-white rounded-3xl p-6 space-y-4 shadow-xs">
            <div>
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                WHILE YOU WAIT
              </span>
              <h3 className="text-base font-extrabold text-white mt-1">
                Get your catalogue ready
              </h3>
              <p className="text-xs text-emerald-200/80 mt-1 leading-relaxed">
                Add products now as drafts — they&apos;ll go live the moment you&apos;re approved.
              </p>
            </div>

            <button
              type="button"
              onClick={() => router.push('/seller/add-product')}
              className="w-full bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold py-3 px-4 rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add first product</span>
            </button>
          </div>

          {/* Card 2: How commission works */}
          <div className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center justify-between hover:border-gray-200 transition cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <Percent className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900">
                  How commission works
                </h4>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  8% on Electronics · weekly payouts
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </div>

          {/* Card 3: Talk to seller support */}
          <div className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center justify-between hover:border-gray-200 transition cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#059669] flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4 stroke-[2.2]" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900">
                  Talk to seller support
                </h4>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Mon–Sat, 9 AM – 8 PM
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </div>

          {/* Bottom Link: Preview seller dashboard */}
          <div className="text-center pt-2">
            <Link
              href="/seller/products"
              className="text-xs font-bold text-gray-500 hover:text-emerald-700 transition"
            >
              Preview your seller dashboard →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

