'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  FileWarning,
  MapPin,
  ShieldAlert,
  Truck,
  Store,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import {
  useAdminShopAction,
  useAdminShops,
  useUpdateAdminShopDocumentStatus,
} from '@/lib/hooks/useAdmin';
import type { Shop, ShopVerificationDocument } from '@/lib/api/types';
import AdminDocumentLightbox, {
  STANDARD_DOC_TYPES,
  docStatusClasses,
  formatDocLabel,
  SensitiveValue,
} from './AdminDocumentLightbox';

function ShopApplicationCard({
  shop,
  onAction,
  onReviewDoc,
  isPending,
  isDocPending,
}: {
  shop: Shop;
  onAction: (shopId: string, action: 'approve' | 'reject') => void;
  onReviewDoc: (shopId: string, doc: ShopVerificationDocument, status: 'approved' | 'rejected' | 'pending') => void;
  isPending: boolean;
  isDocPending: boolean;
}) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const documents = shop.verification_documents ?? [];
  const docMap = new Map(documents.map((doc) => [doc.doc_type, doc]));
  const extraDocs = documents.filter(
    (doc) => !STANDARD_DOC_TYPES.some((std) => std.key === doc.doc_type)
  );
  const orderedDocs = [
    ...STANDARD_DOC_TYPES.map((std) => ({
      meta: std,
      doc: docMap.get(std.key) ?? null,
    })),
    ...extraDocs.map((doc) => ({
      meta: { key: doc.doc_type, label: formatDocLabel(doc.doc_type), description: 'Uploaded document' },
      doc,
    })),
  ];

  const mapsUrl =
    shop.lat != null && shop.lng != null
      ? `https://www.google.com/maps?q=${shop.lat},${shop.lng}`
      : null;
  const fullAddress = [shop.address, shop.city, shop.pincode].filter(Boolean).join(', ');
  const verifiedCount = documents.filter((d) => d.status === 'approved').length;

  return (
    <>
      <article className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Cover photo + Identity & Compliance details */}
          <div className="flex flex-col border-b border-slate-100 lg:col-span-6 lg:border-b-0 lg:border-r">
            <div className="relative h-48 bg-slate-100">
              {shop.photo_url ? (
                <Image
                  src={shop.photo_url}
                  alt={shop.name}
                  fill
                  unoptimized
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-slate-300">
                  <Building2 className="h-10 w-10" aria-hidden="true" />
                  <span className="text-xs font-medium text-slate-400">No storefront photo</span>
                </div>
              )}
              <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-black text-amber-800 shadow-xs">
                  Pending review
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold shadow-xs ${
                    documents.length >= 4
                      ? 'bg-emerald-600 text-white'
                      : documents.length > 0
                        ? 'bg-slate-900/80 text-white'
                        : 'bg-rose-600 text-white'
                  }`}
                >
                  {documents.length} / 4 docs
                </span>
              </div>
              {verifiedCount > 0 && (
                <span className="absolute right-3 top-3 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                  {verifiedCount} verified
                </span>
              )}
            </div>

            <div className="flex-1 space-y-5 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-black text-slate-900">{shop.name}</h2>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">
                    {[shop.category_name, shop.city].filter(Boolean).join(' · ') || 'Category/location not provided'}
                  </p>
                </div>
                <Link
                  href={`/admin/shops/${shop.id}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  Full dossier
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>

              {shop.description && (
                <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
                  {shop.description}
                </p>
              )}

              <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                {(shop.open_time || shop.close_time) && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-slate-600">
                    <Clock className="h-3 w-3 text-slate-400" />
                    {(shop.open_time || '—').slice(0, 5)} – {(shop.close_time || '—').slice(0, 5)}
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 ${
                    shop.has_delivery
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  <Truck className="h-3 w-3" />
                  Delivery {shop.has_delivery ? 'Yes' : 'No'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 ${
                    shop.has_pickup
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  <Store className="h-3 w-3" />
                  Pickup {shop.has_pickup ? 'Yes' : 'No'}
                </span>
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-slate-600">
                  Commission: {shop.commission_rate ?? 0}%
                </span>
              </div>

              {/* Owner & Contact */}
              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                  Owner &amp; Contact
                </h3>
                <dl className="mt-2.5 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-[11px] text-slate-400">Owner name</dt>
                    <dd className="font-bold text-slate-800">{shop.owner_name || 'Not provided'}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-400">Account status</dt>
                    <dd className="font-bold text-slate-800">
                      {shop.owner_is_active === false ? (
                        <span className="text-rose-600">Blocked</span>
                      ) : (
                        <span className="text-emerald-700">Active</span>
                      )}
                      {shop.owner_created_at && (
                        <span className="ml-1 font-normal text-slate-400">
                          · joined {new Date(shop.owner_created_at).toLocaleDateString()}
                        </span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-400">Phone (Shop / Owner)</dt>
                    <dd className="font-semibold text-slate-700">
                      {shop.phone || shop.owner_phone || 'Not provided'}
                      {shop.phone && shop.owner_phone && shop.phone !== shop.owner_phone
                        ? ` / ${shop.owner_phone}`
                        : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-400">Email</dt>
                    <dd className="break-all font-semibold text-slate-700">
                      {shop.owner_email || 'Not provided'}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[11px] text-slate-400">Address</dt>
                    <dd className="flex flex-wrap items-center gap-2 font-semibold text-slate-700">
                      <span>{fullAddress || 'Not provided'}</span>
                      {mapsUrl && (
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                        >
                          <MapPin className="h-3 w-3" />
                          Map ({Number(shop.lat).toFixed(4)}, {Number(shop.lng).toFixed(4)})
                        </a>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-400">Applied on</dt>
                    <dd className="font-semibold text-slate-700">
                      {new Date(shop.created_at).toLocaleString('en-IN')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-400">Products listed</dt>
                    <dd className="font-semibold text-slate-700">
                      {shop.total_products_count ?? shop.products_count ?? 0}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* KYC & Banking Compliance Details */}
              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                  KYC &amp; Bank Details
                </h3>
                <dl className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-[11px] font-medium text-slate-400">GSTIN</dt>
                    <dd className="mt-0.5 font-mono text-xs font-bold text-slate-800">
                      {shop.gstin || <span className="font-sans font-medium text-slate-400">Not provided</span>}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-slate-400">PAN Number</dt>
                    <dd className="mt-0.5 font-mono text-xs font-bold text-slate-800">
                      {shop.pan_number || <span className="font-sans font-medium text-slate-400">Not provided</span>}
                    </dd>
                  </div>
                  <SensitiveValue label="Aadhaar Number" value={shop.aadhaar_number} visibleTail={4} />
                  <SensitiveValue label="Bank Account" value={shop.bank_account} visibleTail={4} />
                  <div>
                    <dt className="text-[11px] font-medium text-slate-400">IFSC Code</dt>
                    <dd className="mt-0.5 font-mono text-xs font-bold text-slate-800">
                      {shop.ifsc_code || <span className="font-sans font-medium text-slate-400">Not provided</span>}
                    </dd>
                  </div>
                  {shop.bank_name && (
                    <div>
                      <dt className="text-[11px] font-medium text-slate-400">Bank Name</dt>
                      <dd className="mt-0.5 text-xs font-bold text-slate-800">{shop.bank_name}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>
          </div>

          {/* Right: Inline Uploaded Documents Gallery + Actions */}
          <div className="flex flex-col justify-between p-5 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-black text-slate-900">
                    <FileCheck2 className="h-4 w-4 text-emerald-600" />
                    Uploaded Documents
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Click any document to inspect full size, then approve or reject individually.
                  </p>
                </div>
                <span className="text-[11px] font-bold text-slate-500">
                  {verifiedCount}/{documents.length} approved
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {orderedDocs.map(({ meta, doc }) => {
                  const docIdx = doc ? documents.findIndex((item) => item.doc_type === doc.doc_type) : -1;

                  if (!doc) {
                    return (
                      <div
                        key={meta.key}
                        className="flex flex-col justify-between rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3"
                      >
                        <div className="flex h-28 flex-col items-center justify-center rounded-lg bg-white text-center text-slate-400">
                          <ShieldAlert className="h-6 w-6 text-slate-300" />
                          <span className="mt-1.5 text-[11px] font-semibold">Not uploaded</span>
                        </div>
                        <div className="mt-2.5">
                          <p className="text-xs font-bold text-slate-700">{meta.label}</p>
                          <p className="text-[10px] text-slate-400">{meta.description}</p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={meta.key}
                      className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(docIdx >= 0 ? docIdx : 0)}
                        className="group relative flex h-32 w-full items-center justify-center overflow-hidden bg-slate-100 text-left"
                      >
                        {doc.file_url ? (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={doc.file_url}
                              alt={`${shop.name} - ${meta.label}`}
                              className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                            />
                            <span className="absolute inset-0 flex items-center justify-center bg-slate-950/0 opacity-0 transition group-hover:bg-slate-950/35 group-hover:opacity-100">
                              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-slate-900 shadow">
                                <ZoomIn className="h-3.5 w-3.5" />
                                Inspect
                              </span>
                            </span>
                          </>
                        ) : (
                          <div className="flex flex-col items-center gap-1 px-3 text-center text-amber-700">
                            <FileWarning className="h-6 w-6 text-amber-500" />
                            <span className="text-[10px] font-semibold">
                              {doc.preview_unavailable ? 'Storage unavailable' : 'Re-upload required'}
                            </span>
                          </div>
                        )}
                        <span
                          className={`absolute left-2 top-2 rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize shadow-xs ${docStatusClasses(doc.status)}`}
                        >
                          {doc.status}
                        </span>
                      </button>

                      <div className="space-y-2 p-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900">{meta.label}</p>
                            {doc.created_at && (
                              <p className="text-[10px] text-slate-400">
                                {new Date(doc.created_at).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                          {doc.file_url && (
                            <a
                              href={doc.file_url}
                              target="_blank"
                              rel="noreferrer"
                              title="Open original"
                              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                        {doc.id && (
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              disabled={isDocPending || doc.status === 'approved'}
                              onClick={() => onReviewDoc(shop.id, doc, 'approved')}
                              className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={isDocPending || doc.status === 'rejected'}
                              onClick={() => onReviewDoc(shop.id, doc, 'rejected')}
                              className="inline-flex items-center justify-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                            >
                              <XCircle className="h-3 w-3" />
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
              <Link
                href={`/admin/shops/${shop.id}`}
                className="text-xs font-bold text-emerald-700 hover:underline"
              >
                View products, orders &amp; payouts &rarr;
              </Link>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => onAction(shop.id, 'reject')}
                  className="rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                >
                  Reject application
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => onAction(shop.id, 'approve')}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  Approve shop
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>

      <AdminDocumentLightbox
        documents={documents}
        activeIndex={lightboxIndex}
        shopName={shop.name}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
        onReview={(doc, status) => onReviewDoc(shop.id, doc, status)}
        isUpdating={isDocPending}
      />
    </>
  );
}

export default function AdminShopApprovalsView() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error, refetch } = useAdminShops({
    status: 'pending',
    page,
    limit: 12,
  });
  const shopAction = useAdminShopAction();
  const docReview = useUpdateAdminShopDocumentStatus();
  const shops = data?.shops ?? [];
  const meta = data?.meta;

  const handleReviewDoc = (
    shopId: string,
    doc: ShopVerificationDocument,
    status: 'approved' | 'rejected' | 'pending'
  ) => {
    if (!doc.id) return;
    docReview.mutate({ shopId, docId: doc.id, status });
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Shop approvals
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Inspect complete shop details, KYC numbers, bank info, and every uploaded document before approving.
          </p>
        </div>
        <Link
          href="/admin/shops"
          className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          View all shops &amp; documents
        </Link>
      </header>

      <div className="flex items-center justify-between rounded-2xl border border-gray-200/80 bg-white p-4">
        <span className="text-xs font-bold text-slate-500">Pending applications</span>
        <span className="text-xl font-black text-slate-900">{meta?.total ?? '—'}</span>
      </div>

      {(shopAction.isError || docReview.isError) && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {(shopAction.error instanceof Error ? shopAction.error.message : null) ||
            (docReview.error instanceof Error ? docReview.error.message : 'Action failed.')}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-5">
          {[1, 2].map((item) => (
            <div key={item} className="h-[460px] animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : isError ? (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">
          <p>{error instanceof Error ? error.message : 'Pending shops could not be loaded.'}</p>
          <button type="button" onClick={() => refetch()} className="mt-2 font-bold underline">
            Try again
          </button>
        </div>
      ) : shops.length ? (
        <div className="space-y-6">
          {shops.map((shop) => (
            <ShopApplicationCard
              key={shop.id}
              shop={shop}
              isPending={shopAction.isPending}
              isDocPending={docReview.isPending}
              onAction={(shopId, action) => shopAction.mutate({ shopId, action })}
              onReviewDoc={handleReviewDoc}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-16 text-center text-slate-500">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold">There are no pending shop applications.</p>
          <p className="mt-1 text-xs text-slate-400">
            Already-approved shops and their uploaded documents can be inspected in{' '}
            <Link href="/admin/shops" className="font-bold text-emerald-700 underline">
              Shops directory
            </Link>
            .
          </p>
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-xs text-slate-500">
            Page {meta.page} of {meta.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= meta.totalPages}
            onClick={() => setPage((current) => current + 1)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
