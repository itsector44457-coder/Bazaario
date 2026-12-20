'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  Package,
  Save,
  Search,
  Sparkles,
} from 'lucide-react';
import type {
  AdminCurationProduct,
  MarketplaceShowcaseConfig,
} from '@/lib/api/storefront';
import {
  useAdminShowcaseCuration,
  useUpdateAdminProductCuration,
  useUpdateAdminShowcaseConfig,
} from '@/lib/hooks/useStorefront';

interface ShowcaseRowDraft {
  is_showcase: boolean;
  showcase_priority: number;
  tag: string;
}

function buildDraft(p: AdminCurationProduct): ShowcaseRowDraft {
  return {
    is_showcase: Boolean(p.is_showcase),
    showcase_priority: Number(p.showcase_priority) || 0,
    tag: p.tag ?? '',
  };
}

export default function AdminShowcaseView() {
  const { data, isLoading, isError, error, refetch } = useAdminShowcaseCuration();
  const updateConfig = useUpdateAdminShowcaseConfig();
  const updateProduct = useUpdateAdminProductCuration();

  const [config, setConfig] = useState<MarketplaceShowcaseConfig>({
    mode: 'auto',
    badge: 'The Bazaario edit',
    title_line_1: 'Your marketplace,',
    title_line_2: 'made local.',
    description: 'Discover standout finds from neighborhood shops and bring more of your city home.',
    cta_label: 'Explore the marketplace',
    cta_url: '/local',
  });
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'showcase'>('all');
  const [drafts, setDrafts] = useState<Record<string, ShowcaseRowDraft>>({});
  const [savedRowId, setSavedRowId] = useState<string | null>(null);
  const [configSaved, setConfigSaved] = useState(false);

  useEffect(() => {
    if (data?.config) setConfig(data.config);
    if (data?.products) {
      setDrafts((prev) => {
        const next: Record<string, ShowcaseRowDraft> = { ...prev };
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
      if (filterMode === 'showcase' && !p.is_showcase) return false;
      if (!term) return true;
      return [p.name, p.shop_name ?? '', p.category_name ?? '']
        .join(' ')
        .toLowerCase()
        .includes(term);
    });
  }, [data?.products, search, filterMode]);

  const showcaseCount = (data?.products ?? []).filter((p) => p.is_showcase).length;

  const setDraft = (id: string, patch: Partial<ShowcaseRowDraft>, product: AdminCurationProduct) => {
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
          is_showcase: draft.is_showcase,
          showcase_priority: Number(draft.showcase_priority) || 0,
          tag: draft.tag.trim() || null,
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
            <Sparkles className="h-7 w-7 text-emerald-600" />
            Made Local showcase
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage the &ldquo;Your marketplace, made local.&rdquo; banner and featured products on the home page &amp; <code className="text-xs font-bold">/local</code> page.
          </p>
        </div>
        <Link
          href="/local"
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          Preview /local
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

      <form
        onSubmit={handleSaveConfig}
        className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-black text-slate-900">Banner copy &amp; product mode</h2>
            <p className="text-xs text-slate-500">
              In <strong>Curated</strong> mode, only products toggled ON below show in the showcase &amp; <code className="text-[11px]">/local</code> edit.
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
            <label className="mb-1 block text-[11px] font-bold text-slate-600">Heading line 1</label>
            <input
              type="text"
              value={config.title_line_1}
              onChange={(e) => setConfig((p) => ({ ...p, title_line_1: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">Heading line 2 (accent)</label>
            <input
              type="text"
              value={config.title_line_2}
              onChange={(e) => setConfig((p) => ({ ...p, title_line_2: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <label className="mb-1 block text-[11px] font-bold text-slate-600">CTA label</label>
            <input
              type="text"
              value={config.cta_label}
              onChange={(e) => setConfig((p) => ({ ...p, cta_label: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="mb-1 block text-[11px] font-bold text-slate-600">CTA URL</label>
            <input
              type="text"
              value={config.cta_url}
              onChange={(e) => setConfig((p) => ({ ...p, cta_url: e.target.value }))}
              placeholder="/local"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="mb-1 block text-[11px] font-bold text-slate-600">Description</label>
            <input
              type="text"
              value={config.description}
              onChange={(e) => setConfig((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs text-slate-500">
            Featured items: <strong className="text-slate-900">{showcaseCount}</strong>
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
            {updateConfig.isPending ? 'Saving...' : 'Save banner settings'}
          </button>
        </div>
      </form>

      {/* Search & filter */}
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
            onClick={() => setFilterMode('showcase')}
            className={`rounded-lg px-3 py-1 cursor-pointer ${
              filterMode === 'showcase' ? 'bg-emerald-600 text-white' : 'text-slate-600'
            }`}
          >
            Featured ({showcaseCount})
          </button>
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
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-3 py-3">Price</th>
                  <th className="px-3 py-3">Show on Made Local</th>
                  <th className="px-3 py-3">Priority</th>
                  <th className="px-3 py-3">Badge / Tag</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => {
                  const draft = drafts[product.id] ?? buildDraft(product);
                  const isSaved = savedRowId === product.id;

                  return (
                    <tr key={product.id} className={draft.is_showcase ? 'bg-emerald-50/30' : 'hover:bg-slate-50/70'}>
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
                            <p className="truncate font-bold text-slate-900 max-w-[220px]">{product.name}</p>
                            <p className="truncate text-[11px] text-slate-500">
                              {[product.shop_name, product.category_name].filter(Boolean).join(' · ')}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 font-bold text-slate-900">
                        ₹{Number(product.price).toLocaleString('en-IN')}
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => setDraft(product.id, { is_showcase: !draft.is_showcase }, product)}
                          className={`rounded-full border px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                            draft.is_showcase
                              ? 'border-emerald-300 bg-emerald-600 text-white'
                              : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          {draft.is_showcase ? 'ON' : 'OFF'}
                        </button>
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          min={0}
                          max={999}
                          value={draft.showcase_priority}
                          onChange={(e) =>
                            setDraft(product.id, { showcase_priority: Number(e.target.value) || 0 }, product)
                          }
                          className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1.5 outline-none focus:border-emerald-600"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="text"
                          value={draft.tag}
                          placeholder="Local Pick"
                          onChange={(e) => setDraft(product.id, { tag: e.target.value }, product)}
                          className="w-32 rounded-lg border border-slate-200 bg-white px-2 py-1.5 outline-none focus:border-emerald-600"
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
    </div>
  );
}
