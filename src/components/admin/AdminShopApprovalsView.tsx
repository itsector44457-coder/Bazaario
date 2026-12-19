'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Building2, CheckCircle2 } from 'lucide-react';
import { useAdminShopAction, useAdminShops } from '@/lib/hooks/useAdmin';
import type { Shop } from '@/lib/api/types';

function ShopApplicationCard({
  shop,
  onAction,
  isPending,
}: {
  shop: Shop;
  onAction: (shopId: string, action: 'approve' | 'reject') => void;
  isPending: boolean;
}) {
  const documents = shop.verification_documents ?? [];

  return (
    <article className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-xs">
      <div className="relative h-44 bg-slate-100">
        {shop.photo_url ? (
          <Image src={shop.photo_url} alt={shop.name} fill unoptimized sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-slate-300">
            <Building2 className="h-10 w-10" aria-hidden="true" />
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-black text-amber-800">
          Pending review
        </span>
      </div>
      <div className="space-y-4 p-5">
        <div>
          <h2 className="text-base font-black text-slate-900">{shop.name}</h2>
          <p className="mt-1 text-xs text-slate-500">
            {[shop.category_name, shop.city].filter(Boolean).join(' · ') || 'Category/location not provided'}
          </p>
        </div>
        <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
          <div><dt className="text-slate-400">Owner</dt><dd className="font-semibold text-slate-700">{shop.owner_name || 'Not provided'}</dd></div>
          <div><dt className="text-slate-400">Contact</dt><dd className="font-semibold text-slate-700">{shop.owner_phone || shop.phone || 'Not provided'}</dd></div>
          <div className="sm:col-span-2"><dt className="text-slate-400">Email</dt><dd className="break-all font-semibold text-slate-700">{shop.owner_email || 'Not provided'}</dd></div>
          <div className="sm:col-span-2"><dt className="text-slate-400">Address</dt><dd className="font-semibold text-slate-700">{[shop.address, shop.city, shop.pincode].filter(Boolean).join(', ') || 'Not provided'}</dd></div>
          <div><dt className="text-slate-400">Application received</dt><dd className="font-semibold text-slate-700">{new Date(shop.created_at).toLocaleDateString()}</dd></div>
          <div><dt className="text-slate-400">Products</dt><dd className="font-semibold text-slate-700">{shop.products_count ?? 0}</dd></div>
        </dl>
        <div className="border-t border-slate-100 pt-4">
          <h3 className="text-xs font-black text-slate-800">Submitted documents</h3>
          {documents.length ? (
            <ul className="mt-2 space-y-1.5 text-xs">
              {documents.map((document) => (
                <li key={document.doc_type}>
                  {document.file_url ? (
                    <a
                      href={document.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-900"
                    >
                      {document.doc_type.replaceAll('_', ' ')} ({document.status})
                    </a>
                  ) : (
                    <span className="text-slate-500">
                      {document.doc_type.replaceAll('_', ' ')} — secure re-upload required
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-slate-500">No documents uploaded yet.</p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={isPending}
            onClick={() => onAction(shop.id, 'reject')}
            className="rounded-xl border border-rose-200 px-3 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
          >
            Reject application
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => onAction(shop.id, 'approve')}
            className="rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            Approve shop
          </button>
        </div>
      </div>
    </article>
  );
}

export default function AdminShopApprovalsView() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error, refetch } = useAdminShops({ status: 'pending', page, limit: 12 });
  const shopAction = useAdminShopAction();
  const shops = data?.shops ?? [];
  const meta = data?.meta;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">Shop approvals</h1>
        <p className="mt-1 text-sm text-slate-500">Review submitted shop records and approve or reject them.</p>
      </header>

      <div className="flex items-center justify-between rounded-2xl border border-gray-200/80 bg-white p-4">
        <span className="text-xs font-bold text-slate-500">Pending applications</span>
        <span className="text-xl font-black text-slate-900">{meta?.total ?? '—'}</span>
      </div>

      {shopAction.isError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {shopAction.error instanceof Error ? shopAction.error.message : 'Shop action failed.'}
        </div>
      )}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => <div key={item} className="h-96 animate-pulse rounded-2xl bg-slate-100" />)}
        </div>
      ) : isError ? (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">
          <p>{error instanceof Error ? error.message : 'Pending shops could not be loaded.'}</p>
          <button type="button" onClick={() => refetch()} className="mt-2 font-bold underline">Try again</button>
        </div>
      ) : shops.length ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {shops.map((shop) => (
            <ShopApplicationCard
              key={shop.id}
              shop={shop}
              isPending={shopAction.isPending}
              onAction={(shopId, action) => shopAction.mutate({ shopId, action })}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-16 text-center text-slate-500">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold">There are no pending shop applications.</p>
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-end gap-3">
          <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold disabled:opacity-50">Previous</button>
          <span className="text-xs text-slate-500">Page {meta.page} of {meta.totalPages}</span>
          <button type="button" disabled={page >= meta.totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold disabled:opacity-50">Next</button>
        </div>
      )}
    </div>
  );
}
