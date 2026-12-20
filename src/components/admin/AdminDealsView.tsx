'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  Flame,
  Package,
  Save,
  Search,
} from 'lucide-react';
import type { AdminCurationProduct, DealsConfig } from '@/lib/api/storefront';
import {
  useAdminDealsCuration,
  useUpdateAdminDealsConfig,
  useUpdateAdminProductCuration,
} from '@/lib/hooks/useStorefront';

const TAG_SUGGESTIONS = ['Flash Sale', 'Hot Deal', 'Best Seller', 'Almost Gone', 'New'];

interface RowDraft {
  is_deal: boolean;
  deal_priority: number;
  tag: string;
  price: string;
  original_price: string;
  deal_expires_at: string;
}

function toDatetimeLocal(value?: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function buildDraft(p: AdminCurationProduct): RowDraft {
  return {
    is_deal: Boolean(p.is_deal),
    deal_priority: Number(p.deal_priority) || 0,
    tag: p.tag ?? '',
    price: String(p.price ?? ''),
    original_price: p.original_price ? String(p.original_price) : '',
    deal_expires_at: toDatetimeLocal(p.deal_expires_at),
  };
}

export default function AdminDealsView() {
  const { data, isLoading, isError, error, refetch } = useAdminDealsCuration();
  const updateConfig = useUpdateAdminDealsConfig();
  const updateProduct = useUpdateAdminProductCuration();

  const [config, setConfig] = useState<DealsConfig>({
    mode: 'auto',
    badge: 'Flash Neighborhood Deals',
    title: 'Deals of the Day',
    subtitle: 'Limited-time offers from local shops — direct from store inventory.',
  });
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'deals'>('all');
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});
  const [savedRowId, setSavedRowId] = useState<string | null>(null);
  const [configSaved, setConfigSaved] = useState(false);

  useEffect(() => {
    if (data?.config) setConfig(data.config);
    if (data?.products) {
      setDrafts((prev) => {
        const next: Record<string, RowDraft> = { ...prev };
        for (const p of data.products) {
          next[p.id] = buildDraft(p);
        }
        return next;
      });
    }
  }, [data]);

  const products = useMemo(() => {
    const list = data?.products ?? [];
    const term = search.trim().toLowerCase();
    return list.filter((p) => {
      if (filterMode === 'deals' && !p.is_deal) return false;
      if (!term) return true;
      return [p.name, p.shop_name ?? '', p.category_name ?? '']
        .join(' ')
        .toLowerCase()
        .includes(term);
    });
  }, [data?.products, search, filterMode]);

  const dealsCount = (data?.products ?? []).filter((p) => p.is_deal).length;

  const setDraft = (id: string, patch: Partial<RowDraft>, product: AdminCurationProduct) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? buildDraft(product)), ...patch },
    }));
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setConfigSaved(false);
    updateConfig.mutate(config, {
      onSuccess: () => {
        setConfigSaved(true);
        setTimeout(() => setConfigSaved(false), 3000);
      },
    });
  };

  const handleSaveProduct = (product: AdminCurationProduct) => {
    const draft = drafts[product.id] ?? buildDraft(product);
    updateProduct.mutate(
      {
        productId: product.id,
        data: {
          is_deal: draft.is_deal,
          deal_priority: Number(draft.deal_priority) || 0,
          tag: draft.tag.trim() || null,
          price: Number(draft.price),
          original_price: draft.original_price.trim() === '' ? null : Number(draft.original_price),
          deal_expires_at: draft.deal_expires_at ? new Date(draft.deal_expires_at).toISOString() : null,
        },
      },
      {
        onSuccess: () => {
          setSavedRowId(product.id);
          setTimeout(() => setSavedRowId((cur) => (cur === product.id ? null : cur)), 2200);
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            <Flame className="h-7 w-7 text-amber-500" />
            Deals of the Day manager
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Choose which products appear on the home Deals strip and the <code className="text-xs font-bold">/deals</code> page.
          </p>
        </div>
        <Link
          href="/deals"
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          Preview /deals
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </header>

      {(updateConfig.isError || updateProduct.isError) && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {(updateConfig.error instanceof Error ? updateConfig.error.message : null) ||
              (updateProduct.error instanceof Error ? updateProduct.error.message : 'Update failed.')}
          </span>
        </div>
      )}

      {/* Config Form */}
      <form
        onSubmit={handleSaveConfig}
        className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-black text-slate-900">Display mode &amp; section copy</h2>
            <p className="text-xs text-slate-500">
              In <strong>Curated</strong> mode, only products toggled ON below appear in Deals of the Day.
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
            {(['auto', 'curated'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setConfig((p) => ({ ...p, mode: m }))}
                className={`rounded-lg px-3.5 py-1.5 capitalize transition cursor-pointer ${
                  config.mode === m ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {m === 'auto' ? 'Auto + Pinned' : 'Curated Only'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">Badge</label>
            <input
              type="text"
              value={config.badge}
              onChange={(e) => setConfig((p) => ({ ...p, badge: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">Title</label>
            <input
              type="text"
              value={config.title}
              onChange={(e) => setConfig((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">Subtitle</label>
            <input
              type="text"
              value={config.subtitle}
              onChange={(e) => setConfig((p) => ({ ...p, subtitle: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs text-slate-500">
            Pinned deals: <strong className="text-slate-900">{dealsCount}</strong>
            {configSaved && (
              <span className="ml-3 inline-flex items-center gap-1 font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Saved
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={updateConfig.isPending}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {updateConfig.isPending ? 'Saving...' : 'Save section settings'}
          </button>
        </div>
      </form>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products, shop, or category"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-600 sm:w-72"
            />
          </label>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`rounded-lg px-3 py-1 cursor-pointer ${
                filterMode === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              All ({data?.products.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('deals')}
              className={`rounded-lg px-3 py-1 cursor-pointer ${
                filterMode === 'deals' ? 'bg-emerald-600 text-white' : 'text-slate-600'
              }`}
            >
              In Deals ({dealsCount})
            </button>
          </div>
        </div>
      </div>

      {/* Product Curation Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        {isLoading ? (
          <p className="p-10 text-center text-sm text-slate-500">Loading products…</p>
        ) : isError ? (
          <div role="alert" className="p-8 text-center text-sm text-rose-700">
            <p>{error instanceof Error ? error.message : 'Products could not be loaded.'}</p>
            <button type="button" onClick={() => refetch()} className="mt-2 font-bold underline">
              Try again
            </button>
          </div>
        ) : products.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">No products match your filter.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-3 py-3">In Deals</th>
                  <th className="px-3 py-3">Priority</th>
                  <th className="px-3 py-3">Sale Price (₹)</th>
                  <th className="px-3 py-3">MRP (₹)</th>
                  <th className="px-3 py-3">Tag</th>
                  <th className="px-3 py-3">Expiry (optional)</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => {
                  const draft = drafts[product.id] ?? buildDraft(product);
                  const saleNum = Number(draft.price);
                  const mrpNum = Number(draft.original_price);
                  const discountPct =
                    Number.isFinite(saleNum) && Number.isFinite(mrpNum) && mrpNum > saleNum
                      ? Math.round(((mrpNum - saleNum) / mrpNum) * 100)
                      : 0;
                  const isSaved = savedRowId === product.id;

                  return (
                    <tr key={product.id} className={draft.is_deal ? 'bg-emerald-50/30' : 'hover:bg-slate-50/70'}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-slate-100 flex items-center justify-center">
                            {product.images?.[0] ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={product.images[0]} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <Package className="h-5 w-5 text-slate-300" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900 max-w-[200px]">{product.name}</p>
                            <p className="truncate text-[11px] text-slate-500">
                              {[product.shop_name, product.category_name].filter(Boolean).join(' · ')}
                              {discountPct > 0 && (
                                <span className="ml-1.5 font-bold text-emerald-700">-{discountPct}%</span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => setDraft(product.id, { is_deal: !draft.is_deal }, product)}
                          className={`rounded-full border px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                            draft.is_deal
                              ? 'border-emerald-300 bg-emerald-600 text-white'
                              : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          {draft.is_deal ? 'ON' : 'OFF'}
                        </button>
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          min={0}
                          max={999}
                          value={draft.deal_priority}
                          onChange={(e) =>
                            setDraft(product.id, { deal_priority: Number(e.target.value) || 0 }, product)
                          }
                          className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1.5 outline-none focus:border-emerald-600"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          min={1}
                          value={draft.price}
                          onChange={(e) => setDraft(product.id, { price: e.target.value }, product)}
                          className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1.5 outline-none focus:border-emerald-600"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          min={0}
                          value={draft.original_price}
                          placeholder="—"
                          onChange={(e) =>
                            setDraft(product.id, { original_price: e.target.value }, product)
                          }
                          className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1.5 outline-none focus:border-emerald-600"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="text"
                          list="deal-tags-list"
                          value={draft.tag}
                          placeholder="Flash Sale"
                          onChange={(e) => setDraft(product.id, { tag: e.target.value }, product)}
                          className="w-28 rounded-lg border border-slate-200 bg-white px-2 py-1.5 outline-none focus:border-emerald-600"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="datetime-local"
                          value={draft.deal_expires_at}
                          onChange={(e) =>
                            setDraft(product.id, { deal_expires_at: e.target.value }, product)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] outline-none focus:border-emerald-600"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={updateProduct.isPending}
                          onClick={() => handleSaveProduct(product)}
                          className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold transition cursor-pointer disabled:opacity-50 ${
                            isSaved
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-900 text-white hover:bg-emerald-700'
                          }`}
                        >
                          {isSaved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                          {isSaved ? 'Saved' : 'Save'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <datalist id="deal-tags-list">
        {TAG_SUGGESTIONS.map((tag) => (
          <option key={tag} value={tag} />
        ))}
      </datalist>
    </div>
  );
}
