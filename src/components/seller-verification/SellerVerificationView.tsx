'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  FileCheck2,
  FileWarning,
  Hourglass,
  Loader2,
  ShieldCheck,
  TriangleAlert,
  Upload,
} from 'lucide-react';
import { useSellerSettings, useVerificationDocuments } from '@/lib/hooks/useSeller';
import { uploadVerification } from '@/lib/api/seller';
import type { SellerApplicationDocumentType } from '@/lib/api/auth';
import { useAuthStore } from '@/lib/store/authStore';

const DOCUMENT_TYPES: Array<{ key: SellerApplicationDocumentType; label: string; hint: string }> = [
  { key: 'shop_front', label: 'Shop front photo', hint: 'Clear photo of your shop entrance with the name board visible.' },
  { key: 'pan_card', label: 'PAN card', hint: 'Photo of the owner PAN card.' },
  { key: 'aadhaar_card', label: 'Aadhaar card', hint: 'Photo of the owner Aadhaar card.' },
  { key: 'bank_proof', label: 'Bank proof', hint: 'Cancelled cheque or bank statement showing account holder name.' },
];

function docStatusChip(status?: string): { text: string; classes: string } {
  switch (status) {
    case 'approved':
      return { text: 'Approved', classes: 'bg-emerald-50 text-emerald-700 ring-emerald-200' };
    case 'rejected':
      return { text: 'Rejected', classes: 'bg-red-50 text-red-600 ring-red-200' };
    case 'pending':
      return { text: 'Pending review', classes: 'bg-amber-50 text-amber-700 ring-amber-200' };
    case 'requested':
      return { text: 'Upload requested by admin', classes: 'bg-rose-50 text-rose-600 ring-rose-200' };
    default:
      return { text: 'Not uploaded', classes: 'bg-gray-50 text-gray-500 ring-gray-200' };
  }
}

function shopStatusChip(status?: string): { text: string; classes: string } {
  switch (status) {
    case 'approved':
      return { text: 'Approved', classes: 'bg-emerald-50 text-emerald-700 ring-emerald-200' };
    case 'rejected':
    case 'suspended':
      return { text: 'Needs attention', classes: 'bg-red-50 text-red-600 ring-red-200' };
    default:
      return { text: 'Under review', classes: 'bg-amber-50 text-amber-700 ring-amber-200' };
  }
}

export default function SellerVerificationView() {
  const qc = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authUser = useAuthStore((s) => s.user);
  const { data: shop, isLoading } = useSellerSettings();
  const { data: documents } = useVerificationDocuments();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedType, setSelectedType] =
    useState<SellerApplicationDocumentType>('shop_front');
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const statusByType = new Map<string, string>();
  for (const doc of documents ?? []) statusByType.set(doc.doc_type, doc.status);

  const uploadedCount = DOCUMENT_TYPES.filter((d) => statusByType.has(d.key)).length;
  const progressPct = Math.round((uploadedCount / DOCUMENT_TYPES.length) * 100);

  const shopStatus = shop?.status ?? 'pending';
  const isApproved = shopStatus === 'approved';
  const needsAttention = shopStatus === 'rejected' || shopStatus === 'suspended';
  const chip = shopStatusChip(shopStatus);

  const applicationId = shop?.id ? `#APP-${shop.id.slice(0, 6).toUpperCase()}` : '—';
  const submittedDate = shop?.created_at
    ? new Date(shop.created_at).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';
  const ownerName = authUser?.name ?? shop?.owner_name ?? 'Seller';

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;

    if (!isAuthenticated) {
      setFeedback({ kind: 'error', text: 'Please sign in as a seller before uploading documents.' });
      return;
    }

    setUploading(true);
    setFeedback(null);
    try {
      await uploadVerification(selectedType, file);
      setFeedback({ kind: 'success', text: 'Document uploaded. It will be reviewed by our team.' });
      qc.invalidateQueries({ queryKey: ['seller', 'verification-documents'] });
      qc.invalidateQueries({ queryKey: ['seller', 'settings'] });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Upload failed. Please try again.',
      });
    } finally {
      setUploading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4" aria-busy="true">
        <div className="h-9 w-56 animate-pulse rounded-lg bg-gray-200" />
        <div className="h-32 animate-pulse rounded-2xl bg-gray-200" />
        <div className="h-72 animate-pulse rounded-2xl bg-gray-200" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-gray-900">
          Shop verification
        </h2>
        <p className="mt-1 text-sm font-medium text-gray-500">
          {shop?.name ? `${shop.name} · ` : ''}Documents your shop needs to go live on Bazaario.
        </p>
      </div>

      {/* Status banner */}
      {isApproved ? (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <p className="min-w-0 flex-1 text-[13px] font-semibold text-emerald-800">
            Your shop is verified and live. Customers can find your storefront and place orders.
          </p>
          {shop?.id && (
            <Link
              href={`/shop/${shop.id}`}
              className="rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              View storefront
            </Link>
          )}
        </div>
      ) : needsAttention ? (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5">
          <TriangleAlert className="h-5 w-5 shrink-0 text-red-500" />
          <p className="text-[13px] font-semibold leading-relaxed text-red-700">
            Your shop could not be approved right now. Please check the documents below, upload
            clear photos for anything rejected or missing, and our team will review again.
          </p>
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5">
          <Hourglass className="h-5 w-5 shrink-0 text-amber-600" />
          <p className="text-[13px] font-semibold leading-relaxed text-amber-800">
            Your shop is under review. Our team checks each uploaded document — you will be
            notified here, by email and SMS once a decision is made.
          </p>
        </div>
      )}

      {/* Application summary */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-6">
        <h3 className="flex items-center gap-2 text-[15px] font-bold text-gray-900">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          Application summary
        </h3>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Application ID</dt>
            <dd className="mt-1 text-sm font-bold text-gray-900">{applicationId}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Shop</dt>
            <dd className="mt-1 truncate text-sm font-bold text-gray-900">{shop?.name ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Owner</dt>
            <dd className="mt-1 truncate text-sm font-bold text-gray-900">{ownerName}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Submitted</dt>
            <dd className="mt-1 text-sm font-bold text-gray-900">{submittedDate}</dd>
          </div>
        </dl>
        <div className="mt-4 flex items-center gap-2">
          <span className="text-[13px] font-medium text-gray-500">Shop status</span>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${chip.classes}`}>
            {chip.text}
          </span>
        </div>
      </section>

      {/* Documents */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-[15px] font-bold text-gray-900">
            <FileCheck2 className="h-5 w-5 text-emerald-600" />
            Documents
          </h3>
          <span className="text-[13px] font-semibold text-gray-400">
            {uploadedCount} of {DOCUMENT_TYPES.length} uploaded
          </span>
        </div>

        <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <ul className="mt-5 divide-y divide-gray-100">
          {DOCUMENT_TYPES.map((doc) => {
            const status = statusByType.get(doc.key);
            const c = docStatusChip(status);
            return (
              <li key={doc.key} className="flex items-start justify-between gap-3 py-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-900">{doc.label}</p>
                  <p className="mt-0.5 text-xs font-medium leading-relaxed text-gray-400">
                    {doc.hint}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${c.classes}`}
                >
                  {c.text}
                </span>
              </li>
            );
          })}
        </ul>

        {/* Upload */}
        <div className="mt-2 rounded-2xl bg-gray-50 px-4 py-4 ring-1 ring-gray-200">
          <p className="flex items-center gap-2 text-sm font-bold text-gray-900">
            <Upload className="h-4 w-4 text-emerald-600" />
            Upload a document
          </p>
          <p className="mt-1 text-xs font-medium text-gray-400">
            JPG, PNG or WebP. Uploading again replaces the previous photo for review.
          </p>
          <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as SellerApplicationDocumentType)}
              aria-label="Document type"
              className="rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-gray-800 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 sm:w-56"
            >
              {DOCUMENT_TYPES.map((doc) => (
                <option key={doc.key} value={doc.key}>
                  {doc.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {uploading ? 'Uploading…' : 'Upload document'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleFile}
            />
          </div>
          {feedback && (
            <p
              className={`mt-3 flex items-center gap-2 text-[13px] font-semibold ${
                feedback.kind === 'success' ? 'text-emerald-700' : 'text-red-600'
              }`}
            >
              {feedback.kind === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <TriangleAlert className="h-4 w-4 shrink-0" />
              )}
              {feedback.text}
            </p>
          )}
        </div>
      </section>

      {/* What happens next */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-6">
        <h3 className="flex items-center gap-2 text-[15px] font-bold text-gray-900">
          <FileWarning className="h-5 w-5 text-emerald-600" />
          What happens next
        </h3>
        <ol className="mt-4 space-y-3.5">
          {[
            {
              title: 'Upload clear documents',
              text: 'Make sure photos are readable and cropped to the edges — blurry uploads are the most common reason for rejection.',
            },
            {
              title: 'Our team reviews them',
              text: 'Each document is checked individually. Its status above updates from "Pending review" once checked.',
            },
            {
              title: 'Your shop goes live',
              text: 'Once approved, your storefront appears to customers near you and you can start receiving orders.',
            },
          ].map((step, i) => (
            <li key={step.title} className="flex gap-3.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[13px] font-extrabold text-emerald-700 ring-1 ring-emerald-200">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-gray-900">{step.title}</p>
                <p className="mt-0.5 text-[13px] font-medium leading-relaxed text-gray-500">
                  {step.text}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
