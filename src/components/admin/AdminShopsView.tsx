'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Eye, FileCheck2, Mail, PackagePlus, Plus, Search, Store } from 'lucide-react';
import { useAdminShopAction, useAdminShops, useSeedDemoCatalog, useUpdateAdminCommission } from '@/lib/hooks/useAdmin';
import type { Shop } from '@/lib/api/types';
import { shopStatusClasses } from './AdminDocumentLightbox';
import AdminAddShopModal from './AdminAddShopModal';

const STATUSES = [
  { value: 'all', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'rejected', label: 'Rejected' },
];

function exportShops(shops: Shop[]) {
  const rows = [
    [
      'Shop',
      'Owner',
      'Email',
      'Phone',
      'Category',
      'City',
      'Pincode',
      'GSTIN',
      'PAN',
      'Aadhaar',
      'Bank Account',
      'IFSC',
      'Documents Uploaded',
      'Documents Verified',
      'Products',
      'Orders',
      'Revenue',
      'Status',
      'Commission rate',
      'Created at',
    ],
    ...shops.map((shop) => [
      shop.name,
      shop.owner_name,
      shop.owner_email,
      shop.owner_phone || shop.phone,
      shop.category_name,
      shop.city,
      shop.pincode,
      shop.gstin,
      shop.pan_number,
      shop.aadhaar_number,
      shop.bank_account,
      shop.ifsc_code,
      shop.docs_count ?? shop.verification_documents?.length ?? 0,
      shop.verified_docs_count ?? 0,
      shop.products_count ?? 0,
      shop.orders_count ?? 0,
      shop.total_revenue ?? 0,
      shop.status,
      shop.commission_rate,
      shop.created_at,
    ]),
  ];
  const csv = rows
    .map((row) => row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'bazaario-shops-page.csv';
  link.click();
  URL.revokeObjectURL(url);
}

function ShopAvatar({ shop }: { shop: Shop }) {
  return (
    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-emerald-50 text-emerald-700">
      {shop.photo_url ? (
        <Image src={shop.photo_url} alt="" fill unoptimized sizes="40px" className="object-cover" />
      ) : (
        <Store className="h-5 w-5" aria-hidden="true" />
      )}
    </div>
  );
}

function KycBadges({ shop }: { shop: Shop }) {
  const items = [
    { label: 'GST', present: Boolean(shop.gstin) },
    { label: 'PAN', present: Boolean(shop.pan_number) },
    { label: 'UID', present: Boolean(shop.aadhaar_number) },
    { label: 'Bank', present: Boolean(shop.bank_account && shop.ifsc_code) },
  ];
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((item) => (
        <span
          key={item.label}
          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
            item.present ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
          }`}
        >
          {item.label}
        </span>
      ))}
    </div>
  );
}

export default function AdminShopsView({ className = '' }: { className?: string }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [commissionDrafts, setCommissionDrafts] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [isAddShopOpen, setIsAddShopOpen] = useState(false);
  const query = useAdminShops({ q: search.trim() || undefined, status, page, limit: 20 });
  const shopAction = useAdminShopAction();
  const commissionMutation = useUpdateAdminCommission();
  const seedDemo = useSeedDemoCatalog();
  const [demoMessage, setDemoMessage] = useState<string | null>(null);
  const shops = query.data?.shops ?? [];
  const meta = query.data?.meta;

  const saveCommission = (shop: Shop) => {
    const rawRate = commissionDrafts[shop.id] ?? String(shop.commission_rate ?? '');
    const rate = Number(rawRate);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      setActionError('Commission rate must be between 0 and 100.');
      return;
    }
    setActionError(null);
    commissionMutation.mutate(
      { shopId: shop.id, rate },
      {
        onSuccess: () =>
          setCommissionDrafts((drafts) => {
            const next = { ...drafts };
            delete next[shop.id];
            return next;
          }),
      }
    );
  };

  return (
    <div className={`space-y-6 ${className}`}>
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Shops directory
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Inspect full shop dossiers, KYC compliance, uploaded documents, products, orders, and payouts.
          </p>
        </div>
        <div className="hidden shrink-0 items-center gap-2 sm:inline-flex">
          <button
            type="button"
            disabled={seedDemo.isPending}
            onClick={() =>
              seedDemo.mutate(undefined, {
                onSuccess: (r) =>
                  setDemoMessage(
                    `Demo catalogue ready: ${r.products_created} naye products add hue (${r.products_existing} pehle se the), ${r.shops_created} nayi shops bani. Seller login: ${r.demo_seller_email} / ${r.demo_seller_password}`
                  ),
                onError: (e) => setDemoMessage(e instanceof Error ? e.message : 'Demo products add nahi ho paye. Backend migration check karo.'),
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 shadow-sm transition hover:bg-emerald-50 disabled:opacity-50"
          >
            <PackagePlus className="h-4 w-4" />
            {seedDemo.isPending ? 'Products add ho rahe hain…' : 'Demo products add karo (54)'}
          </button>
          <button
            type="button"
            onClick={() => setIsAddShopOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Add shop
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:max-w-lg">
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-bold text-slate-400">Matching shops</p>
          <p className="mt-1 text-2xl font-black text-slate-900">{meta?.total ?? '—'}</p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-bold text-slate-400">Page</p>
          <p className="mt-1 text-2xl font-black text-slate-900">
            {meta ? `${meta.page} / ${meta.totalPages}` : '—'}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search shop, owner, email, city, GST/PAN"
              className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 sm:w-80"
            />
          </label>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            {STATUSES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAddShopOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 sm:hidden"
          >
            <Plus className="h-3.5 w-3.5" />
            Add shop
          </button>
          <button
            type="button"
            disabled={!shops.length}
            onClick={() => exportShops(shops)}
            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50"
          >
            Export page CSV
          </button>
        </div>
      </div>

      {demoMessage && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {demoMessage}
        </div>
      )}

      {(actionError || shopAction.isError || commissionMutation.isError) && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {actionError ||
            (shopAction.error instanceof Error ? shopAction.error.message : null) ||
            (commissionMutation.error instanceof Error ? commissionMutation.error.message : 'Shop update failed.')}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white">
        {query.isLoading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading shops…</p>
        ) : query.isError ? (
          <div role="alert" className="p-8 text-center text-sm text-rose-700">
            <p>{query.error instanceof Error ? query.error.message : 'Shops could not be loaded.'}</p>
            <button type="button" onClick={() => query.refetch()} className="mt-2 font-bold underline">
              Try again
            </button>
          </div>
        ) : shops.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1140px] text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 bg-slate-50 text-[10px] font-black uppercase text-slate-400">
                  <th className="px-4 py-3">Shop</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Category / City</th>
                  <th className="px-4 py-3">KYC / Tax</th>
                  <th className="px-4 py-3">Docs</th>
                  <th className="px-4 py-3">Products / Orders</th>
                  <th className="px-4 py-3">Commission</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {shops.map((shop) => {
                  const docsCount = shop.docs_count ?? shop.verification_documents?.length ?? 0;
                  const verifiedDocs = shop.verified_docs_count ?? 0;

                  return (
                    <tr key={shop.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <Link href={`/admin/shops/${shop.id}`} className="group flex items-center gap-3">
                          <ShopAvatar shop={shop} />
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900 group-hover:text-emerald-700 group-hover:underline">
                              {shop.name}
                            </p>
                            <p className="truncate text-slate-500">{shop.phone || 'Phone not provided'}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{shop.owner_name || 'Not provided'}</p>
                        <p className="text-slate-500">{shop.owner_email || 'Email not provided'}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {[shop.category_name, shop.city].filter(Boolean).join(' · ') || 'Not provided'}
                      </td>
                      <td className="px-4 py-3">
                        <KycBadges shop={shop} />
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/shops/${shop.id}?tab=documents`}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold hover:opacity-85 ${
                            docsCount === 0
                              ? 'border-rose-200 bg-rose-50 text-rose-700'
                              : verifiedDocs === docsCount
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-amber-200 bg-amber-50 text-amber-800'
                          }`}
                        >
                          <FileCheck2 className="h-3 w-3" />
                          {docsCount} ({verifiedDocs} ok)
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-800">
                          {shop.total_products_count ?? shop.products_count ?? 0} products
                        </p>
                        <p className="text-slate-500">
                          {shop.orders_count ?? 0} orders · ₹{Number(shop.total_revenue ?? 0).toLocaleString('en-IN')}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.1"
                            value={commissionDrafts[shop.id] ?? String(shop.commission_rate ?? '')}
                            onChange={(event) =>
                              setCommissionDrafts((drafts) => ({
                                ...drafts,
                                [shop.id]: event.target.value,
                              }))
                            }
                            disabled={shop.status !== 'approved'}
                            aria-label={`Commission rate for ${shop.name}`}
                            className="w-16 rounded-lg border border-gray-200 px-2 py-1 disabled:bg-gray-50"
                          />
                          <span className="text-slate-500">%</span>
                          {shop.status === 'approved' && (
                            <button
                              type="button"
                              onClick={() => saveCommission(shop)}
                              disabled={commissionMutation.isPending}
                              className="ml-1 font-bold text-emerald-700 hover:underline disabled:opacity-50"
                            >
                              Save
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-bold capitalize ${shopStatusClasses(shop.status)}`}
                        >
                          {shop.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/admin/shops/${shop.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Link>
                          <Link
                            href={`/admin/emails?shopId=${shop.id}`}
                            title={`Email bhejo: ${shop.name} (${shop.owner_email ?? 'bina email'})`}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                          >
                            <Mail className="h-3.5 w-3.5" />
                            Email
                          </Link>
                          {shop.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={shopAction.isPending}
                                onClick={() => shopAction.mutate({ shopId: shop.id, action: 'approve' })}
                                className="font-bold text-emerald-700 hover:underline disabled:opacity-50"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={shopAction.isPending}
                                onClick={() => shopAction.mutate({ shopId: shop.id, action: 'reject' })}
                                className="font-bold text-rose-600 hover:underline disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {shop.status === 'approved' && (
                            <button
                              type="button"
                              disabled={shopAction.isPending}
                              onClick={() => shopAction.mutate({ shopId: shop.id, action: 'suspend' })}
                              className="font-bold text-rose-600 hover:underline disabled:opacity-50"
                            >
                              Suspend
                            </button>
                          )}
                          {(shop.status === 'suspended' || shop.status === 'rejected') && (
                            <button
                              type="button"
                              disabled={shopAction.isPending}
                              onClick={() => shopAction.mutate({ shopId: shop.id, action: 'approve' })}
                              className="font-bold text-emerald-700 hover:underline disabled:opacity-50"
                            >
                              Approve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-8 text-center text-sm text-slate-500">No shops match these filters.</p>
        )}
      </div>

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

      <AdminAddShopModal
        open={isAddShopOpen}
        onClose={() => setIsAddShopOpen(false)}
        onCreated={() => {
          setPage(1);
          setStatus('all');
          setSearch('');
        }}
      />
    </div>
  );
}
