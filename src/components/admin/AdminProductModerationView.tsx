'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Package, ShieldAlert } from 'lucide-react';
import AdminSidebar from './AdminSidebar';
import AdminHeaderNav from './AdminHeaderNav';
import { useFlaggedProducts, useModerateProduct } from '@/lib/hooks/useAdmin';
import type { Product } from '@/lib/api/types';

function ProductCard({
  product,
  onAction,
  isPending,
}: {
  product: Product;
  onAction: (productId: string, action: 'approve' | 'remove' | 'flag') => void;
  isPending: boolean;
}) {
  const image = product.images?.[0];

  return (
    <article className="bg-white rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden flex flex-col">
      <div className="relative h-48 bg-slate-100">
        {image ? (
          <Image src={image} alt={product.name} fill unoptimized sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-slate-300">
            <Package className="h-10 w-10" aria-hidden="true" />
          </div>
        )}
        <span className={`absolute left-3 top-3 rounded-md px-2.5 py-1 text-[11px] font-black text-white ${
          product.is_flagged ? 'bg-rose-500' : 'bg-slate-600'
        }`}>
          {product.is_flagged ? 'Flagged' : product.status || 'Unflagged'}
        </span>
      </div>
      <div className="flex flex-1 flex-col justify-between space-y-4 p-4">
        <div>
          <h2 className="line-clamp-2 text-sm font-bold text-slate-900">{product.name}</h2>
          <p className="mt-1 text-xs font-medium text-slate-500">
            {[product.shop_name, product.category_name].filter(Boolean).join(' · ') || 'Shop/category not provided'}
          </p>
          <p className="mt-2 text-base font-black text-slate-900">₹{Number(product.price).toLocaleString('en-IN')}</p>
          <p className="mt-1 text-[11px] text-slate-400">
            Listed {new Date(product.created_at).toLocaleDateString()}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
          {product.is_flagged ? (
            <>
              <button
                type="button"
                disabled={isPending}
                onClick={() => onAction(product.id, 'remove')}
                className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
              >
                Remove listing
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => onAction(product.id, 'approve')}
                className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                Clear flag
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={isPending}
              onClick={() => onAction(product.id, 'flag')}
              className="col-span-2 rounded-xl border border-amber-200 px-3 py-2 text-xs font-bold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
            >
              Flag for review
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default function AdminProductModerationView() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [page, setPage] = useState(1);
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
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex antialiased">
      <AdminSidebar
        activeTab="moderation"
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <AdminHeaderNav onOpenSidebar={() => setMobileSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">Product moderation</h1>
            <p className="text-sm font-medium text-slate-500 mt-1">Review product records and apply moderation actions.</p>
          </div>

          <div className="flex items-center gap-2">
            {[{ value: false, label: 'Flagged products' }, { value: true, label: 'All products' }].map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  setShowAll(tab.value);
                  setPage(1);
                }}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  showAll === tab.value
                    ? 'bg-[#064e3b] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
            <span className="ml-auto text-xs text-slate-500">{meta?.total ?? '—'} records</span>
          </div>

          {moderation.isError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700" role="alert">
              {moderation.error instanceof Error ? moderation.error.message : 'Moderation action failed.'}
            </div>
          )}

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((item) => <div key={item} className="h-80 animate-pulse rounded-2xl bg-slate-100" />)}
            </div>
          ) : isError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700" role="alert">
              <p>{error instanceof Error ? error.message : 'Products could not be loaded.'}</p>
              <button type="button" onClick={() => refetch()} className="mt-2 font-bold underline">Try again</button>
            </div>
          ) : products.length ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAction={handleAction}
                  isPending={moderation.isPending}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-16 text-center text-slate-500">
              <ShieldAlert className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm font-semibold">No products in this view.</p>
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
              <span className="text-xs text-slate-500">Page {meta.page} of {meta.totalPages}</span>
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

          <section className="rounded-2xl bg-[#064e3b] p-6 text-white space-y-3">
            <h2 className="font-black text-sm tracking-wide">Moderation guidelines</h2>
            <p className="text-xs text-emerald-100/90 font-medium">
              Verify listing details and evidence before clearing or removing a product. Actions apply to the live product record.
            </p>
          </section>
        </main>
      </div>
    </div>
  );
}
