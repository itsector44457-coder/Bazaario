'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Edit2,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import AdminSidebar from './AdminSidebar';
import AdminHeaderNav from './AdminHeaderNav';
import {
  useAdminCategories,
  useCreateAdminCategory,
  useDeleteAdminCategory,
  useUpdateAdminCategory,
} from '@/lib/hooks/useAdmin';
import type { Category } from '@/lib/api/types';

const ICON_CHOICES = ['shopping-basket', 'shirt', 'smartphone', 'pill', 'sofa', 'book-open', 'car', 'paw-print', 'baby', 'sparkles'];
const EMOJI_BY_ICON: Record<string, string> = {
  'shopping-basket': '🧺', shirt: '👕', smartphone: '📱', pill: '💊', sofa: '🛋️',
  'book-open': '📚', car: '🚗', 'paw-print': '🐾', baby: '👶', sparkles: '✨', tag: '🏷️',
};

function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function categoryIcon(iconName: string | undefined, name: string): string {
  const icon = EMOJI_BY_ICON[iconName ?? 'tag'];
  return icon ?? (name.trim().charAt(0).toUpperCase() || '🏷️');
}

interface CategoryFormState {
  name: string;
  slug: string;
  icon_name: string;
  description: string;
  sort_order: number;
  is_active: boolean;
}

const EMPTY_FORM: CategoryFormState = {
  name: '',
  slug: '',
  icon_name: 'shopping-basket',
  description: '',
  sort_order: 0,
  is_active: true,
};

export default function AdminCategoriesView() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [toastTone, setToastTone] = useState<'success' | 'error'>('success');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
  const [editing, setEditing] = useState<Category | null>(null);

  const query = useAdminCategories();
  const createCategory = useCreateAdminCategory();
  const updateCategory = useUpdateAdminCategory();
  const deleteCategory = useDeleteAdminCategory();

  const rows = query.data ?? [];
  const platformCategories = useMemo(() => rows.filter((row) => !row.parent_id), [rows]);
  const subcategoriesByParent = useMemo(() => {
    const map = new Map<string, Category[]>();
    rows.filter((row) => row.parent_id).forEach((sub) => {
      const bucket = map.get(sub.parent_id as string) ?? [];
      bucket.push(sub);
      map.set(sub.parent_id as string, bucket);
    });
    return map;
  }, [rows]);
  const sellerSubcategories = rows.filter((row) => row.parent_id);

  const filteredPlatform = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return platformCategories;
    const subsFor = (parentId: string) => (subcategoriesByParent.get(parentId) ?? [])
      .some((sub) => sub.name.toLowerCase().includes(term) || (sub.owner_shop_name ?? '').toLowerCase().includes(term));
    return platformCategories.filter(
      (category) =>
        category.name.toLowerCase().includes(term) ||
        category.slug.toLowerCase().includes(term) ||
        subsFor(category.id)
    );
  }, [platformCategories, subcategoriesByParent, search]);

  const notify = (message: string, tone: 'success' | 'error' = 'success') => {
    setToastTone(tone);
    setToast(message);
    setTimeout(() => setToast(null), 3200);
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setForm({
      name: category.name,
      slug: category.slug,
      icon_name: category.icon_name || 'shopping-basket',
      description: category.description ?? '',
      sort_order: category.sort_order ?? 0,
      is_active: category.is_active !== false,
    });
  };

  const submitForm = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      notify('Category name is required.', 'error');
      return;
    }
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      icon_name: form.icon_name,
      description: form.description.trim() || undefined,
      sort_order: Number(form.sort_order) || 0,
    };
    if (editing) {
      updateCategory.mutate(
        { id: editing.id, data: { ...payload, is_active: form.is_active } },
        {
          onSuccess: () => { notify(`Updated "${payload.name}".`); setEditing(null); },
          onError: (error) => notify(error instanceof Error ? error.message : 'Update failed.', 'error'),
        }
      );
      return;
    }
    createCategory.mutate(payload, {
      onSuccess: () => { notify(`Category "${payload.name}" created.`); setForm(EMPTY_FORM); },
      onError: (error) => notify(error instanceof Error ? error.message : 'Creation failed.', 'error'),
    });
  };

  const toggleActive = (category: Category) => {
    updateCategory.mutate(
      { id: category.id, data: { is_active: category.is_active === false } },
      {
        onSuccess: () => notify(`"${category.name}" is now ${category.is_active === false ? 'active' : 'hidden'}.`),
        onError: (error) => notify(error instanceof Error ? error.message : 'Update failed.', 'error'),
      }
    );
  };

  const removeCategory = (category: Category) => {
    deleteCategory.mutate(category.id, {
      onSuccess: () => notify(`Deleted "${category.name}".`),
      onError: (error) => notify(error instanceof Error ? error.message : 'Delete failed.', 'error'),
    });
  };

  const formBusy = createCategory.isPending || updateCategory.isPending;

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900 flex antialiased">
      <AdminSidebar
        activeTab="categories"
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <AdminHeaderNav onOpenSidebar={() => setMobileSidebarOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
          <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">Category taxonomy</h1>
              <p className="text-xs sm:text-sm font-medium text-slate-500 mt-1">
                Admins maintain platform categories · sellers create their own subcategories
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-xl border border-gray-200/80 bg-white px-3 py-2 text-[11px] font-bold text-slate-600">
                {platformCategories.length} platform
              </span>
              <span className="rounded-xl border border-gray-200/80 bg-white px-3 py-2 text-[11px] font-bold text-slate-600">
                {sellerSubcategories.length} seller subs
              </span>
            </div>
          </header>

          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Taxonomy metrics">
            {[
              { label: 'Platform categories', value: platformCategories.length },
              { label: 'Seller subcategories', value: sellerSubcategories.length },
              { label: 'Products filed', value: rows.reduce((total, row) => total + (row.product_count ?? 0), 0) },
              { label: 'Hidden records', value: rows.filter((row) => row.is_active === false).length },
            ].map((metric) => (
              <article key={metric.label} className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs">
                <p className="text-[11px] font-bold text-slate-400">{metric.label}</p>
                <p className="mt-1 text-2xl font-black text-slate-900">{metric.value.toLocaleString('en-IN')}</p>
              </article>
            ))}
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-3">
              <label className="relative block">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search categories or seller subcategories"
                  className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500"
                />
              </label>

              {query.isLoading ? (
                <p className="rounded-2xl border border-gray-200/80 bg-white p-8 text-center text-sm text-slate-500">Loading taxonomy…</p>
              ) : query.isError ? (
                <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
                  <p>{query.error instanceof Error ? query.error.message : 'Categories could not be loaded.'}</p>
                  <button type="button" onClick={() => query.refetch()} className="mt-2 font-bold underline">Try again</button>
                </div>
              ) : filteredPlatform.length ? (
                filteredPlatform.map((category) => {
                  const subs = subcategoriesByParent.get(category.id) ?? [];
                  const isOpen = expanded[category.id] ?? false;
                  return (
                    <article key={category.id} className="bg-white rounded-2xl border border-gray-200/80 shadow-2xs overflow-hidden">
                      <div className="p-4 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => setExpanded((prev) => ({ ...prev, [category.id]: !isOpen }))}
                            className="text-slate-400 hover:text-slate-600 transition"
                            aria-label={isOpen ? `Collapse ${category.name}` : `Expand ${category.name}`}
                          >
                            {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                          </button>
                          <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-lg shadow-2xs">
                            {categoryIcon(category.icon_name, category.name)}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-bold text-xs sm:text-sm text-slate-900 truncate">{category.name}</h4>
                            <p className="text-[11px] text-slate-400 font-medium truncate">
                              {subs.length} seller subs · {(category.product_count ?? 0).toLocaleString('en-IN')} products
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="hidden sm:inline text-[10px] font-mono text-slate-400 max-w-28 truncate">{category.slug}</span>
                          <button
                            type="button"
                            onClick={() => toggleActive(category)}
                            disabled={updateCategory.isPending}
                            className={`w-9 h-5 rounded-full transition relative flex items-center ${category.is_active !== false ? 'bg-emerald-600' : 'bg-slate-300'}`}
                            aria-label={`Toggle visibility for ${category.name}`}
                          >
                            <span className={`w-4 h-4 rounded-full bg-white shadow-xs transition transform ${category.is_active !== false ? 'translate-x-4.5' : 'translate-x-0.5'}`} />
                          </button>
                          <button type="button" onClick={() => openEdit(category)} className="text-slate-400 hover:text-slate-700 p-1" aria-label={`Edit ${category.name}`}>
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCategory(category)}
                            disabled={deleteCategory.isPending}
                            className="text-slate-400 hover:text-rose-600 p-1 disabled:opacity-50"
                            aria-label={`Delete ${category.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {isOpen && (
                        <div className="px-4 pb-4 pt-1 bg-slate-50/60 border-t border-gray-100 space-y-2">
                          <p className="text-[10px] font-black uppercase tracking-wide text-slate-400">Seller subcategory records (read-only)</p>
                          {subs.length ? (
                            <div className="flex flex-wrap gap-2">
                              {subs.map((sub) => (
                                <span key={sub.id} className="text-xs font-semibold px-3 py-1 rounded-full bg-white border border-gray-200/80 text-slate-700 shadow-2xs">
                                  {sub.name}
                                  <span className="text-slate-400"> · {sub.owner_shop_name ?? sub.owner_name ?? 'seller'} · {sub.product_count ?? 0} products</span>
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">No seller subcategories yet. Sellers can create their own under this category from the product listing flow.</p>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })
              ) : (
                <p className="rounded-2xl border border-gray-200/80 bg-white p-8 text-center text-sm text-slate-500">No categories match this search.</p>
              )}
            </div>

            <aside className="lg:col-span-5 bg-white rounded-2xl border border-gray-200/80 shadow-2xs p-6 space-y-4 lg:sticky lg:top-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-black text-slate-900 text-base tracking-tight">
                  {editing ? `Edit "${editing.name}"` : 'Add platform category'}
                </h3>
                {editing && (
                  <button type="button" onClick={() => { setEditing(null); setForm(EMPTY_FORM); }} className="text-xs font-bold text-emerald-700 hover:underline">
                    + New instead
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                Platform categories are the shared storefront taxonomy. Subcategories are owned by sellers.
              </p>

              <form onSubmit={submitForm} className="space-y-4 text-xs">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Category name</label>
                  <input
                    value={form.name}
                    onChange={(event) => setForm((prev) => ({
                      ...prev,
                      name: event.target.value,
                      slug: editing ? prev.slug : slugify(event.target.value),
                    }))}
                    placeholder="e.g. Stationery & Books"
                    className="w-full bg-white border border-gray-200/80 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Slug</label>
                  <input
                    value={form.slug}
                    onChange={(event) => setForm((prev) => ({ ...prev, slug: slugify(event.target.value) }))}
                    placeholder="auto-generated"
                    className="w-full bg-white border border-gray-200/80 rounded-xl px-3 py-2 font-mono text-[11px] text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1.5">Icon</label>
                  <div className="grid grid-cols-5 gap-2">
                    {ICON_CHOICES.map((icon) => (
                      <button
                        key={icon}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, icon_name: icon }))}
                        className={`h-9 rounded-xl border text-base flex items-center justify-center transition ${
                          form.icon_name === icon
                            ? 'border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600'
                            : 'border-gray-200 hover:bg-slate-50'
                        }`}
                        aria-label={`Choose icon ${icon}`}
                      >
                        {categoryIcon(icon, icon)}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Description</label>
                  <textarea
                    value={form.description}
                    onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                    rows={2}
                    placeholder="What belongs in this category"
                    className="w-full bg-white border border-gray-200/80 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <label className="text-[11px] font-bold text-slate-500 block mb-1">Sort order</label>
                    <input
                      type="number"
                      value={form.sort_order}
                      onChange={(event) => setForm((prev) => ({ ...prev, sort_order: Number(event.target.value) }))}
                      className="w-24 bg-white border border-gray-200/80 rounded-xl px-3 py-2 text-xs font-bold text-center text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-200"
                    />
                  </div>
                  <label className="flex items-center gap-2 pt-4 font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(event) => setForm((prev) => ({ ...prev, is_active: event.target.checked }))}
                      className="rounded text-emerald-600 focus:ring-0"
                    />
                    <span>Visible</span>
                  </label>
                </div>

                {(createCategory.isError || updateCategory.isError) && (
                  <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
                    {(createCategory.error instanceof Error && createCategory.error.message) ||
                      (updateCategory.error instanceof Error && updateCategory.error.message) ||
                      'Request failed.'}
                  </p>
                )}

                <div className="flex gap-2">
                  {editing && (
                    <button
                      type="button"
                      onClick={() => { setEditing(null); setForm(EMPTY_FORM); }}
                      className="flex-1 py-2.5 rounded-xl border border-gray-200 text-slate-700 font-black text-xs transition hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={formBusy}
                    className={`flex-1 py-2.5 rounded-xl text-white font-black text-xs shadow-xs transition flex items-center justify-center gap-1.5 ${
                      editing ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-emerald-600 hover:bg-emerald-700'
                    } disabled:opacity-50`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{formBusy ? 'Saving…' : editing ? 'Save changes' : 'Create category'}</span>
                  </button>
                </div>
              </form>
            </aside>
          </div>
        </main>
      </div>

      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 ${
            toastTone === 'error' ? 'bg-rose-600' : 'bg-slate-900'
          }`}
          role="status"
        >
          <CheckCircle2 className={`w-4 h-4 ${toastTone === 'error' ? 'text-rose-200' : 'text-emerald-400'}`} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
