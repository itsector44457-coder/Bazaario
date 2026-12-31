'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileWarning, Loader2, Upload, X } from 'lucide-react';
import { useVerificationDocuments } from '@/lib/hooks/useSeller';
import { uploadVerification } from '@/lib/api/seller';
import type { SellerApplicationDocumentType } from '@/lib/api/auth';

const DOC_LABELS: Record<string, string> = {
  shop_front: 'Shop Front Photo',
  pan_card: 'PAN Card Photo',
  aadhaar_card: 'Aadhaar Card Photo',
  bank_proof: 'Bank Proof',
};

/**
 * Shown in the seller panel when Super Admin has requested a document
 * (kyc_documents.status === 'requested'). Seller can upload right from
 * the popup; the document then goes back to 'pending' for admin review.
 */
export default function SellerDocumentRequestPopup() {
  const qc = useQueryClient();
  const { data: documents } = useVerificationDocuments();
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const [uploadingType, setUploadingType] = useState<string | null>(null);
  const [justUploaded, setJustUploaded] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingTypeRef = useRef<SellerApplicationDocumentType | null>(null);

  const requested = (documents ?? []).filter((d) => d.status === 'requested');
  const dismissKey = requested
    .map((d) => d.doc_type)
    .sort()
    .join(',');

  if (requested.length === 0 || dismissedKey === dismissKey) return null;

  const openPicker = (docType: string) => {
    pendingTypeRef.current = docType as SellerApplicationDocumentType;
    setUploadError(null);
    fileInputRef.current?.click();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.currentTarget.value = '';
    const docType = pendingTypeRef.current;
    if (!file || !docType) return;

    setUploadingType(docType);
    setUploadError(null);
    try {
      await uploadVerification(docType, file);
      setJustUploaded(docType);
      qc.invalidateQueries({ queryKey: ['seller', 'verification-documents'] });
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Upload fail ho gaya. Please try again.'
      );
    } finally {
      setUploadingType(null);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-[80] w-[350px] max-w-[calc(100vw-2rem)] rounded-3xl border border-amber-200 bg-white shadow-2xl">
      <div className="flex items-start gap-3 px-5 pb-3 pt-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-200">
          <FileWarning className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black text-slate-900">Document required</p>
          <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-500">
            Super Admin ne aapki shop ke liye neeche wala document manga hai. Upload karte hi
            wo review ke liye unke paas chala jayega.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDismissedKey(dismissKey)}
          aria-label="Dismiss"
          className="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <ul className="space-y-2 px-5 pb-2">
        {requested.map((doc) => {
          const label = DOC_LABELS[doc.doc_type] ?? doc.doc_type;
          const uploading = uploadingType === doc.doc_type;
          const done = justUploaded === doc.doc_type;
          return (
            <li
              key={doc.doc_type}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 px-3.5 py-2.5"
            >
              <span className="min-w-0 truncate text-[13px] font-bold text-slate-800">
                {label}
              </span>
              {done ? (
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                  Uploaded
                </span>
              ) : (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => openPicker(doc.doc_type)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {uploading ? 'Uploading…' : 'Upload'}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {uploadError && (
        <p className="mx-5 mb-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
          {uploadError}
        </p>
      )}

      <div className="px-5 pb-4 pt-1">
        <Link
          href="/seller/verification"
          className="text-xs font-bold text-emerald-700 hover:underline"
        >
          Open Verification page →
        </Link>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFile}
      />
    </div>
  );
}
