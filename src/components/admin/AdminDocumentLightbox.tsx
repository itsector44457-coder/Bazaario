'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileWarning,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import type { ShopVerificationDocument } from '@/lib/api/types';

export const STANDARD_DOC_TYPES: { key: string; label: string; description: string }[] = [
  { key: 'shop_front', label: 'Shop Front Photo', description: 'Exterior storefront signage image' },
  { key: 'pan_card', label: 'PAN Card', description: 'Owner or business PAN proof' },
  { key: 'aadhaar_card', label: 'Aadhaar Card', description: 'Owner identity verification' },
  { key: 'bank_proof', label: 'Bank Proof', description: 'Cancelled cheque or passbook' },
];

export function formatDocLabel(docType: string): string {
  return (
    STANDARD_DOC_TYPES.find((item) => item.key === docType)?.label ??
    docType
      .replaceAll('_', ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
  );
}

export function docStatusClasses(status?: string): string {
  switch (status) {
    case 'approved':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'rejected':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

export function shopStatusClasses(status?: string): string {
  switch (status) {
    case 'approved':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'pending':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'suspended':
    case 'rejected':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function maskSensitive(value?: string | null, visibleTail = 4): string {
  if (!value) return 'Not provided';
  const clean = String(value).trim();
  if (clean.length <= visibleTail) return clean;
  return `${'•'.repeat(Math.min(clean.length - visibleTail, 8))}${clean.slice(-visibleTail)}`;
}

export function SensitiveValue({
  label,
  value,
  visibleTail = 4,
}: {
  label: string;
  value?: string | null;
  visibleTail?: number;
}) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!value) {
    return (
      <div>
        <dt className="text-[11px] font-medium text-slate-400">{label}</dt>
        <dd className="mt-0.5 text-xs font-medium text-slate-400">Not provided</dd>
      </div>
    );
  }

  const copy = () => {
    void navigator.clipboard?.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div>
      <dt className="text-[11px] font-medium text-slate-400">{label}</dt>
      <dd className="mt-0.5 flex items-center gap-1.5">
        <span className="font-mono text-xs font-bold text-slate-800 break-all">
          {revealed ? value : maskSensitive(value, visibleTail)}
        </span>
        <button
          type="button"
          onClick={() => setRevealed((prev) => !prev)}
          title={revealed ? 'Hide value' : 'Reveal value'}
          aria-label={revealed ? `Hide ${label}` : `Reveal ${label}`}
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={copy}
          title="Copy"
          aria-label={`Copy ${label}`}
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
      </dd>
    </div>
  );
}

export default function AdminDocumentLightbox({
  documents,
  activeIndex,
  shopName,
  onClose,
  onChangeIndex,
  onReview,
  isUpdating,
}: {
  documents: ShopVerificationDocument[];
  activeIndex: number | null;
  shopName: string;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
  onReview?: (doc: ShopVerificationDocument, status: 'approved' | 'rejected' | 'pending') => void;
  isUpdating?: boolean;
}) {
  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight' && documents.length > 1) {
        onChangeIndex((activeIndex + 1) % documents.length);
      }
      if (event.key === 'ArrowLeft' && documents.length > 1) {
        onChangeIndex((activeIndex - 1 + documents.length) % documents.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, documents.length, onChangeIndex, onClose]);

  if (activeIndex === null || !documents[activeIndex]) return null;
  const doc = documents[activeIndex];
  const canNavigate = documents.length > 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`${formatDocLabel(doc.doc_type)} preview`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-black text-slate-900">{formatDocLabel(doc.doc_type)}</h2>
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize ${docStatusClasses(doc.status)}`}>
                {doc.status}
              </span>
              {canNavigate && (
                <span className="text-[11px] font-semibold text-slate-400">
                  {activeIndex + 1} / {documents.length}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {shopName}
              {doc.created_at ? ` · Uploaded ${new Date(doc.created_at).toLocaleString('en-IN')}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {doc.file_url && (
              <a
                href={doc.file_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open original
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close document preview"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="relative flex min-h-[340px] flex-1 items-center justify-center overflow-auto bg-slate-900 p-4">
          {canNavigate && (
            <button
              type="button"
              onClick={() => onChangeIndex((activeIndex - 1 + documents.length) % documents.length)}
              aria-label="Previous document"
              className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/90 p-2 text-slate-800 shadow-lg hover:bg-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
          {doc.file_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={doc.file_url}
              alt={`${shopName} - ${formatDocLabel(doc.doc_type)}`}
              className="max-h-[65vh] max-w-full rounded-lg object-contain shadow-lg"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-center text-slate-300">
              <FileWarning className="h-10 w-10 text-amber-400" />
              <p className="text-sm font-semibold">Preview unavailable</p>
              <p className="max-w-sm text-xs text-slate-400">
                {doc.preview_unavailable
                  ? 'Signed storage URL could not be generated. Check Cloudinary environment variables or ask the seller to re-upload.'
                  : 'This document needs to be securely re-uploaded.'}
              </p>
            </div>
          )}
          {canNavigate && (
            <button
              type="button"
              onClick={() => onChangeIndex((activeIndex + 1) % documents.length)}
              aria-label="Next document"
              className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/90 p-2 text-slate-800 shadow-lg hover:bg-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </div>

        {onReview && doc.id && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3">
            <span className="text-xs font-medium text-slate-500">
              Review this document individually before finalizing shop approval.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {doc.status !== 'pending' && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => onReview(doc, 'pending')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Mark pending
                </button>
              )}
              <button
                type="button"
                disabled={isUpdating || doc.status === 'rejected'}
                onClick={() => onReview(doc, 'rejected')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
              >
                <XCircle className="h-3.5 w-3.5" />
                Reject doc
              </button>
              <button
                type="button"
                disabled={isUpdating || doc.status === 'approved'}
                onClick={() => onReview(doc, 'approved')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Approve doc
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
