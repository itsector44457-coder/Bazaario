'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Image as ImageIcon,
  Megaphone,
  Save,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  type StartupPopupConfig,
  uploadAdminStorefrontImage,
} from '@/lib/api/storefront';
import { useAdminPopup, useUpdateAdminPopup } from '@/lib/hooks/useStorefront';

const CTA_PRESETS = [
  { label: 'Explore Deals', url: '/deals' },
  { label: 'Explore Made Local', url: '/local' },
  { label: 'Browse All Products', url: '/search' },
  { label: 'Register Your Shop', url: '/seller/register' },
];

export default function AdminPopupView() {
  const { data, isLoading, isError, error, refetch } = useAdminPopup();
  const updatePopup = useUpdateAdminPopup();

  const [form, setForm] = useState<StartupPopupConfig>({
    enabled: false,
    badge: 'Special Offer',
    title: 'Welcome to Bazaario',
    message: 'Shop verified local stores near you with fast doorstep delivery and fresh daily deals.',
    image_url: '',
    cta_label: 'Explore Deals',
    cta_url: '/deals',
    frequency: 'once_per_session',
    delay_ms: 800,
  });
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    if (data) {
      setForm({
        enabled: data.enabled,
        badge: data.badge || '',
        title: data.title || '',
        message: data.message || '',
        image_url: data.image_url || '',
        cta_label: data.cta_label || '',
        cta_url: data.cta_url || '',
        frequency: data.frequency || 'once_per_session',
        delay_ms: Number.isFinite(data.delay_ms) ? data.delay_ms : 800,
      });
    }
  }, [data]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setIsUploading(true);
    try {
      const uploaded = await uploadAdminStorefrontImage(file);
      setForm((prev) => ({ ...prev, image_url: uploaded.url }));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedAt(null);
    updatePopup.mutate(form, {
      onSuccess: () => setSavedAt(new Date().toLocaleTimeString('en-IN')),
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-12 w-72 animate-pulse rounded-2xl bg-slate-200/70" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-[520px] animate-pulse rounded-2xl bg-slate-200/70 lg:col-span-7" />
          <div className="h-[520px] animate-pulse rounded-2xl bg-slate-200/70 lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">
        <p>{error instanceof Error ? error.message : 'Could not load startup popup settings.'}</p>
        <button type="button" onClick={() => refetch()} className="mt-2 font-bold underline">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            <Megaphone className="h-7 w-7 text-emerald-600" />
            Startup popup
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Control the welcome / promo popup shown to shoppers when they open Bazaario.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setForm((prev) => ({ ...prev, enabled: !prev.enabled }))}
          className={`inline-flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs font-extrabold transition cursor-pointer ${
            form.enabled
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              form.enabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'
            }`}
          />
          {form.enabled ? 'Popup Active (ON)' : 'Popup Disabled (OFF)'}
        </button>
      </header>

      {(updatePopup.isError || uploadError) && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{uploadError || (updatePopup.error instanceof Error ? updatePopup.error.message : 'Save failed.')}</span>
        </div>
      )}

      {savedAt && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          Startup popup saved &amp; published live at {savedAt}. Visitors will see the updated version on refresh.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Form */}
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs lg:col-span-7"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Badge text</label>
              <input
                type="text"
                maxLength={60}
                value={form.badge}
                onChange={(e) => setForm((p) => ({ ...p, badge: e.target.value }))}
                placeholder="e.g. Festive Sale · Up to 50% Off"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Show frequency</label>
              <select
                value={form.frequency}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    frequency: e.target.value as StartupPopupConfig['frequency'],
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
              >
                <option value="once_per_session">Once per browser session</option>
                <option value="once_per_day">Once per day (24 hours)</option>
                <option value="always">Every home page visit</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">Popup heading *</label>
            <input
              type="text"
              required={form.enabled}
              maxLength={140}
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Weekend Mega Bazaar is Live!"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">Message</label>
            <textarea
              rows={3}
              maxLength={600}
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="Short announcement or promo message shown inside the popup..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
            />
          </div>

          {/* Image Upload or URL */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">Banner image (optional)</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                value={form.image_url}
                onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))}
                placeholder="https://... or upload an image"
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
              />
              <label className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition">
                <Upload className="h-4 w-4" />
                {isUploading ? 'Uploading...' : 'Upload'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  disabled={isUploading}
                  className="sr-only"
                />
              </label>
              {form.image_url && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, image_url: '' }))}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Button text (CTA)</label>
              <input
                type="text"
                maxLength={50}
                value={form.cta_label}
                onChange={(e) => setForm((p) => ({ ...p, cta_label: e.target.value }))}
                placeholder="Explore Deals"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Button link (URL)</label>
              <input
                type="text"
                value={form.cta_url}
                onChange={(e) => setForm((p) => ({ ...p, cta_url: e.target.value }))}
                placeholder="/deals or https://..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CTA_PRESETS.map((preset) => (
              <button
                key={preset.url}
                type="button"
                onClick={() => setForm((p) => ({ ...p, cta_label: preset.label, cta_url: preset.url }))}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600 hover:border-emerald-300 hover:text-emerald-800 cursor-pointer"
              >
                {preset.label} ({preset.url})
              </button>
            ))}
          </div>

          <div className="max-w-xs">
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Open delay (milliseconds)
            </label>
            <input
              type="number"
              min={0}
              max={10000}
              step={100}
              value={form.delay_ms}
              onChange={(e) => setForm((p) => ({ ...p, delay_ms: Number(e.target.value) || 0 }))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              {(form.delay_ms / 1000).toFixed(1)}s after home page loads (0–10s).
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={updatePopup.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {updatePopup.isPending ? 'Saving...' : 'Save popup settings'}
            </button>
          </div>
        </form>

        {/* Live Preview */}
        <div className="space-y-3 lg:sticky lg:top-24 lg:col-span-5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Eye className="h-4 w-4 text-emerald-600" />
              Live popup preview
            </span>
            <span className={form.enabled ? 'text-emerald-700' : 'text-slate-400'}>
              {form.enabled ? 'Will show to shoppers' : 'Hidden (draft)'}
            </span>
          </div>

          <div className="rounded-3xl bg-slate-900/90 p-5 sm:p-6">
            <div className="relative overflow-hidden rounded-3xl bg-white shadow-2xl">
              <button
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow"
              >
                <X className="h-4 w-4" />
              </button>

              {form.image_url ? (
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.image_url}
                    alt="Popup preview"
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex aspect-[16/8] w-full flex-col items-center justify-center bg-gradient-to-br from-[#042d1f] via-[#065f46] to-[#059669] text-emerald-100">
                  <ImageIcon className="h-8 w-8 opacity-60" />
                  <span className="mt-1.5 text-[11px] font-semibold opacity-75">
                    Optional banner image
                  </span>
                </div>
              )}

              <div className="space-y-3 p-5 text-center">
                {form.badge && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                    <Sparkles className="h-3 w-3" />
                    {form.badge}
                  </span>
                )}
                <h3 className="text-xl font-black tracking-tight text-slate-900">
                  {form.title || 'Popup Heading'}
                </h3>
                {form.message && (
                  <p className="text-xs leading-relaxed text-slate-600">{form.message}</p>
                )}
                {form.cta_label && (
                  <div className="pt-2">
                    <span className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#059669] px-5 py-3 text-xs font-extrabold text-white shadow-sm">
                      {form.cta_label}
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
