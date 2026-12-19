'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ExternalLink, Package, ShieldAlert, X } from 'lucide-react';
import AdminSidebar from './AdminSidebar';
import AdminHeaderNav from './AdminHeaderNav';
import { useFlaggedProducts, useModerateProduct } from '@/lib/hooks/useAdmin';
import type { Product } from '@/lib/api/types';

function StatusBadge({ product }: { product: Product }) {
  if (product.is_flagged) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-inset ring-rose-200">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
        Flagged
      </span>
    );
  }
  const status = (product.status || 'active').toLowerCase();
  const tone =
    status === 'active'
      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
      : status === 'low_stock'
      ? 'bg-amber-50 text-amber-700 ring-amber-200'
      : 'bg-slate-100 text-slate-600 ring-slate-200';
  const dotTone =
    status === 'active'
      ? 'bg-emerald-500'
      : status === 'low_stock'
      ? 'bg-amber-500'
      : 'bg-slate-400';

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ring-1 ring-inset ${tone}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dotTone}`} />
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export default function AdminProductModerationView() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [page, setPage] = useState(1);
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);
  const { data, isLoading, isError, error, refetch } = useFlaggedProducts({
    all: showAll,
    page,
  });
  const moderation = useModerateProduct();
  const products = data?.products ?? [];
  const meta = data?.meta;

  const handleAction = (productId: string, action: 'approve' | 'remove' | 'flag') => {
    moderation.mutate({ productId, action });
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900 flex antialiased">
      <AdminSidebar
        activeTab="moderation"
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <AdminHeaderNav onOpenSidebar={() => setMobileSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-5 max-w-7xl w-full mx-auto">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Product moderation
            </h1>
            <p className="text-sm font-medium text-slate-500 mt-1">
              Review product records and apply moderation actions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { value: false, label: 'Flagged products' },
              { value: true, label: 'All products' },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  setShowAll(tab.value);
                  setPage(1);
                }}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  showAll === tab.value
                    ? 'bg-[#064e3b] text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
            <span className="ml-auto text-xs font-medium text-slate-500">
              {meta?.total ?? '—'} {meta?.total === 1 ? 'record' : 'records'}
            </span>
          </div>

          {moderation.isError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700" role="alert">
              {moderation.error instanceof Error ? moderation.error.message : 'Moderation action failed.'}
            </div>
          )}

          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
            {isLoading ? (
              <div className="divide-y divide-slate-100">
                {[1, 2, 3, 4].map((item) => (
                  <div key={item} className="flex items-center gap-4 px-5 py-3.5">
                    <div className="h-11 w-11 shrink-0 animate-pulse rounded-xl bg-slate-100" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-48 animate-pulse rounded bg-slate-100" />
                      <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
                    </div>
                    <div className="h-8 w-28 animate-pulse rounded-lg bg-slate-100" />
                  </div>
                ))}
              </div>
            ) : isError ? (
              <div className="p-8 text-center text-sm text-rose-700" role="alert">
                <p>{error instanceof Error ? error.message : 'Products could not be loaded.'}</p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-2 font-bold underline cursor-pointer"
                >
                  Try again
                </button>
              </div>
            ) : products.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="py-3 pl-5 pr-3">Product</th>
                      <th className="py-3 px-3">Shop</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Price</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Listed</th>
                      <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {products.map((product) => {
                      const image = product.images?.[0];
                      return (
                        <tr key={product.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 pl-5 pr-3">
                            <div className="flex items-center gap-3 min-w-[210px]">
                              <button
                                type="button"
                                onClick={() => image && setPreviewProduct(product)}
                                title={image ? 'Click to preview image' : 'No image'}
                                className={`relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 ${
                                  image ? 'cursor-zoom-in hover:ring-2 hover:ring-emerald-400' : 'cursor-default'
                                }`}
                              >
                                {image ? (
                                  <Image
                                    src={image}
                                    alt={product.name}
                                    fill
                                    unoptimized
                                    sizes="44px"
                                    className="object-cover"
                                  />
                                ) : (
                                  <span className="flex h-full w-full items-center justify-center text-slate-300">
                                    <Package className="h-5 w-5" aria-hidden="true" />
                                  </span>
                                )}
                              </button>
                              <div className="min-w-0">
                                <p className="truncate max-w-[240px] text-[13px] font-bold text-slate-900">
                                  {product.name}
                                </p>
                                <Link
                                  href={`/product?id=${encodeURIComponent(product.id)}`}
                                  target="_blank"
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-emerald-700 transition"
                                >
                                  <span>View listing</span>
                                  <ExternalLink className="h-3 w-3" />
                                </Link>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap font-medium text-slate-700">
                            {product.shop_name || '—'}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap text-slate-500">
                            {product.category_name || '—'}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap text-[13px] font-bold text-slate-900">
                            ₹{Number(product.price).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <StatusBadge product={product} />
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap text-slate-500">
                            {new Date(product.created_at).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="py-3 pl-3 pr-5 whitespace-nowrap">
                            <div className="flex items-center justify-end gap-2">
                              {product.is_flagged ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={moderation.isPending}
                                    onClick={() => handleAction(product.id, 'remove')}
                                    className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-[11px] font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                  <button
                                    type="button"
                                    disabled={moderation.isPending}
                                    onClick={() => handleAction(product.id, 'approve')}
                                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                                  >
                                    Clear flag
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  disabled={moderation.isPending}
                                  onClick={() => handleAction(product.id, 'flag')}
                                  className="rounded-lg border border-amber-200 bg-amber-50/40 px-3 py-1.5 text-[11px] font-bold text-amber-700 transition hover:bg-amber-50 disabled:opacity-50 cursor-pointer"
                                >
                                  Flag for review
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
              <div className="py-16 text-center text-slate-500">
                <ShieldAlert className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm font-semibold">No products in this view.</p>
              </div>
            )}
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer"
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
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}

          <section className="rounded-2xl border border-emerald-900/10 bg-[#064e3b] px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-sm">Moderation guidelines</h2>
              <p className="text-xs text-emerald-100/85 mt-0.5">
                Verify listing details and click any thumbnail to preview its image before clearing or removing a product.
              </p>
            </div>
          </section>
        </main>
      </div>

      {previewProduct && previewProduct.images?.[0] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setPreviewProduct(null)}
        >
          <div
            className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">{previewProduct.name}</p>
                <p className="text-[11px] text-slate-500">
                  {[previewProduct.shop_name, previewProduct.category_name].filter(Boolean).join(' · ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewProduct(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Close preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="relative aspect-[4/3] w-full bg-slate-100">
              <Image
                src={previewProduct.images[0]}
                alt={previewProduct.name}
                fill
                unoptimized
                className="object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
