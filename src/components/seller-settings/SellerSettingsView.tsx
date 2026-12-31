'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  BellRing,
  Camera,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Save,
  ShieldCheck,
  MapPin,
  TriangleAlert,
} from 'lucide-react';
import {
  useSellerCategories,
  useSellerSettings,
  useUpdateSellerSettings,
} from '@/lib/hooks/useSeller';
import { uploadImage } from '@/lib/api/products';
import { detectShopLocationByGPS } from '@/lib/location';
import type { Shop } from '@/lib/api/types';

interface FormState {
  name: string;
  description: string;
  category_id: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  lat: number | null;
  lng: number | null;
  open_time: string;
  close_time: string;
  has_delivery: boolean;
  has_pickup: boolean;
  gstin: string;
  bank_account: string;
  ifsc_code: string;
}

function fromShop(shop?: Shop | null): FormState {
  return {
    name: shop?.name ?? '',
    description: shop?.description ?? '',
    category_id: shop?.category_id ?? '',
    phone: shop?.phone ?? '',
    address: shop?.address ?? '',
    city: shop?.city ?? '',
    pincode: shop?.pincode ?? '',
    lat: shop?.lat ?? null,
    lng: shop?.lng ?? null,
    open_time: shop?.open_time ?? '',
    close_time: shop?.close_time ?? '',
    has_delivery: shop?.has_delivery ?? false,
    has_pickup: shop?.has_pickup ?? false,
    gstin: shop?.gstin ?? '',
    bank_account: shop?.bank_account ?? '',
    ifsc_code: shop?.ifsc_code ?? '',
  };
}

const inputClasses =
  'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-900 outline-none transition placeholder:font-normal placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-bold text-gray-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs font-medium text-gray-400">{hint}</span>}
    </label>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-xl border border-gray-200 bg-gray-50/60 px-4 py-3 text-left transition hover:border-gray-300"
    >
      <span>
        <span className="block text-sm font-bold text-gray-900">{label}</span>
        <span className="block text-xs font-medium text-gray-400">{description}</span>
      </span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-emerald-600' : 'bg-gray-300'}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`}
        />
      </span>
    </button>
  );
}

function Card({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-6">
      <h3 className="text-[15px] font-bold text-gray-900">{title}</h3>
      {subtitle && <p className="mt-0.5 text-[13px] font-medium text-gray-400">{subtitle}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function SellerSettingsView() {
  const { data: shop, isLoading } = useSellerSettings();
  const { data: categoriesData } = useSellerCategories();
  const updateSettings = useUpdateSellerSettings();

  const [form, setForm] = useState<FormState>(fromShop(null));
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [coverBusy, setCoverBusy] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [hydratedFor, setHydratedFor] = useState<string | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  // Sync the form with the real shop record when it first loads (render-phase
  // adjustment, per React docs — never overwrites later edits or refetches).
  if (shop && hydratedFor !== shop.id) {
    setHydratedFor(shop.id);
    setForm(fromShop(shop));
    setCoverUrl(shop.photo_url ?? null);
  }

  const platformCategories = categoriesData?.platform ?? [];
  const dirty = shop ? JSON.stringify(form) !== JSON.stringify(fromShop(shop)) : false;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const handleCoverChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    setCoverBusy(true);
    setCoverError(null);
    try {
      const { url } = await uploadImage(file);
      await updateSettings.mutateAsync({ photo_url: url });
      setCoverUrl(url);
    } catch (err) {
      setCoverError(err instanceof Error ? err.message : 'Cover image upload failed.');
    } finally {
      setCoverBusy(false);
    }
  };

  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const handleGpsLocation = async () => {
    setGpsBusy(true);
    setGpsError(null);
    try {
      const loc = await detectShopLocationByGPS();
      set('lat', loc.lat);
      set('lng', loc.lng);
      if (loc.city) set('city', loc.city);
      if (loc.pincode) set('pincode', loc.pincode);
    } catch (err) {
      setGpsError(err instanceof Error ? err.message : 'Location nahi mil payi. Dobara try karo.');
    } finally {
      setGpsBusy(false);
    }
  };

  const handleSave = async () => {
    setSaveError(null);
    setSaved(false);
    try {
      await updateSettings.mutateAsync({
        name: form.name.trim(),
        description: form.description.trim(),
        category_id: form.category_id || undefined,
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        pincode: form.pincode.trim(),
        lat: form.lat ?? undefined,
        lng: form.lng ?? undefined,
        open_time: form.open_time.trim(),
        close_time: form.close_time.trim(),
        has_delivery: form.has_delivery,
        has_pickup: form.has_pickup,
        gstin: form.gstin.trim(),
        bank_account: form.bank_account.trim(),
        ifsc_code: form.ifsc_code.trim().toUpperCase(),
      });
      setSaved(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save settings. Please try again.');
    }
  };

  const handleDiscard = () => {
    setForm(fromShop(shop));
    setSaveError(null);
    setSaved(false);
  };

  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-9 w-64 animate-pulse rounded-lg bg-gray-200" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-56 animate-pulse rounded-2xl bg-gray-200" />
        ))}
      </div>
    );
  }

  const isApproved = shop?.status === 'approved';

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-gray-900">Store settings</h2>
        <p className="mt-1 text-sm font-medium text-gray-500">
          These details appear on your storefront and invoices. Changes save to your live shop.
        </p>
      </div>

      {!isApproved && shop && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5">
          <TriangleAlert className="h-5 w-5 shrink-0 text-amber-600" />
          <p className="min-w-0 flex-1 text-[13px] font-semibold text-amber-800">
            Your shop is{' '}
            {shop.status === 'rejected' || shop.status === 'suspended'
              ? 'not approved yet'
              : 'under review'}
            . Complete verification so customers can discover and order from you.
          </p>
          <Link
            href="/seller/verification"
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-amber-700"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Go to verification
          </Link>
        </div>
      )}

      {saved && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          Settings saved. Your storefront now shows the updated details.
        </div>
      )}
      {saveError && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-semibold text-red-700">
          <TriangleAlert className="h-5 w-5 shrink-0" />
          {saveError}
        </div>
      )}

      {/* Store profile */}
      <Card title="Store profile" subtitle="Shown on your storefront page.">
        <div className="space-y-5">
          <div>
            <span className="mb-1.5 block text-[13px] font-bold text-gray-700">Store photo</span>
            <div className="flex items-center gap-4">
              {coverUrl ? (
                <Image
                  src={coverUrl}
                  alt="Shop photo"
                  width={160}
                  height={96}
                  className="h-24 w-40 shrink-0 rounded-2xl object-cover ring-1 ring-gray-200"
                />
              ) : (
                <span className="flex h-24 w-40 shrink-0 items-center justify-center rounded-2xl bg-gray-50 text-sm font-semibold text-gray-400 ring-1 ring-gray-200">
                  No photo yet
                </span>
              )}
              <div>
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  disabled={coverBusy}
                  className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-[13px] font-bold text-gray-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-60"
                >
                  {coverBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                  {coverBusy ? 'Uploading…' : coverUrl ? 'Change photo' : 'Upload photo'}
                </button>
                <p className="mt-2 text-xs font-medium text-gray-400">
                  JPG, PNG or WebP. This is the photo customers see for your shop.
                </p>
                {coverError && <p className="mt-1 text-xs font-semibold text-red-600">{coverError}</p>}
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleCoverChange}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Store name">
              <input
                className={inputClasses}
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="e.g. Sharma Kirana Store"
              />
            </Field>
            <Field label="Category">
              <select
                className={inputClasses}
                value={form.category_id}
                onChange={(e) => set('category_id', e.target.value)}
              >
                <option value="">Select a category</option>
                {platformCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="About your store">
            <textarea
              className={`${inputClasses} min-h-[96px] resize-y`}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder="Tell customers what your store sells, since when, and anything helpful."
            />
          </Field>

          <Field label="Contact phone" hint="Customers may use this number to reach your store.">
            <input
              className={inputClasses}
              value={form.phone}
              onChange={(e) => set('phone', e.target.value)}
              placeholder="e.g. +91 98XXXXXX00"
              inputMode="tel"
            />
          </Field>
        </div>
      </Card>

      {/* Location, hours & fulfilment */}
      <Card title="Location, hours & fulfilment" subtitle="Where you are, when you are open, and how orders reach customers.">
        <div className="space-y-5">
          <Field label="Store address">
            <input
              className={inputClasses}
              value={form.address}
              onChange={(e) => set('address', e.target.value)}
              placeholder="Shop no, street, landmark"
            />
          </Field>
          <div>
            <button
              type="button"
              onClick={handleGpsLocation}
              disabled={gpsBusy}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-[13px] font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60"
            >
              {gpsBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
              {gpsBusy ? 'Location dhundh rahe hain...' : 'GPS se dukaan ki location lo'}
            </button>
            {form.lat != null && form.lng != null && (
              <p className="mt-1.5 text-xs font-semibold text-emerald-600">
                Location set hai — buyers ko asal distance dikhega. Save karna mat bhoolna.
              </p>
            )}
            {gpsError && <p className="mt-1.5 text-xs font-semibold text-red-600">{gpsError}</p>}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="City">
              <input
                className={inputClasses}
                value={form.city}
                onChange={(e) => set('city', e.target.value)}
                placeholder="e.g. Bhopal"
              />
            </Field>
            <Field label="PIN code">
              <input
                className={inputClasses}
                value={form.pincode}
                onChange={(e) => set('pincode', e.target.value)}
                placeholder="e.g. 462001"
                inputMode="numeric"
              />
            </Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Opens at">
              <input
                className={inputClasses}
                value={form.open_time}
                onChange={(e) => set('open_time', e.target.value)}
                placeholder="e.g. 10:00 AM"
              />
            </Field>
            <Field label="Closes at">
              <input
                className={inputClasses}
                value={form.close_time}
                onChange={(e) => set('close_time', e.target.value)}
                placeholder="e.g. 9:00 PM"
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Toggle
              checked={form.has_delivery}
              onChange={(v) => set('has_delivery', v)}
              label="Home delivery"
              description="Accept orders that are delivered to customers."
            />
            <Toggle
              checked={form.has_pickup}
              onChange={(v) => set('has_pickup', v)}
              label="Store pickup"
              description="Let customers pick up orders from your store."
            />
          </div>
        </div>
      </Card>

      {/* GST & payout bank */}
      <Card title="GST & payout bank account" subtitle="Used on invoices and for settling your payouts.">
        <div className="space-y-5">
          <Field label="GSTIN">
            <input
              className={inputClasses}
              value={form.gstin}
              onChange={(e) => set('gstin', e.target.value.toUpperCase())}
              placeholder="e.g. 23ABCDE1234F1Z5"
            />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Bank account number">
              <input
                className={inputClasses}
                value={form.bank_account}
                onChange={(e) => set('bank_account', e.target.value)}
                placeholder="Account number for payouts"
                inputMode="numeric"
              />
            </Field>
            <Field label="IFSC code">
              <input
                className={inputClasses}
                value={form.ifsc_code}
                onChange={(e) => set('ifsc_code', e.target.value.toUpperCase())}
                placeholder="e.g. HDFC0001234"
              />
            </Field>
          </div>
        </div>
      </Card>

      {/* Notifications — honest info, no fake toggles */}
      <Card title="Order notifications">
        <div className="flex items-start gap-3.5 rounded-xl bg-gray-50 px-4 py-3.5 ring-1 ring-gray-200">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-600 ring-1 ring-gray-200">
            <BellRing className="h-[18px] w-[18px]" />
          </span>
          <p className="text-[13px] font-medium leading-relaxed text-gray-600">
            You are notified in-app (bell icon in the top bar) and by email whenever a customer
            places or updates an order, and when a customer messages your store. WhatsApp alerts
            for sellers are not enabled yet — we will show them here once they are live.
          </p>
        </div>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-gray-400">
          {dirty ? 'You have unsaved changes.' : 'All changes are saved.'}
        </p>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleDiscard}
            disabled={!dirty || updateSettings.isPending}
            className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-sm font-bold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            Discard
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || updateSettings.isPending}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {updateSettings.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {updateSettings.isPending ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
