'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  FileWarning,
  IndianRupee,
  Loader2,
  Mail,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShoppingBag,
  Star,
  Store,
  Truck,
  User as UserIcon,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import {
  useAdminShopAction,
  useAdminShopDetail,
  useUpdateAdminCommission,
  useUpdateAdminShopDocumentStatus,
  useRequestShopDocument,
  useUpdateAdminShopLocation,
} from '@/lib/hooks/useAdmin';
import type { ShopVerificationDocument } from '@/lib/api/types';
import { useShopStates, useStateCities } from '@/lib/hooks/useShops';
import { detectShopLocationByGPS } from '@/lib/location';
import AdminDocumentLightbox, {
  STANDARD_DOC_TYPES,
  SensitiveValue,
  docStatusClasses,
  formatDocLabel,
  shopStatusClasses,
} from './AdminDocumentLightbox';
import AdminShopProductForm from './AdminShopProductForm';

type TabKey = 'overview' | 'documents' | 'products' | 'orders' | 'payouts';

function formatInr(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export default function AdminShopDetailView({ shopId }: { shopId: string }) {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get('tab') as TabKey | null;
  const [activeTab, setActiveTab] = useState<TabKey>(
    initialTabParam && ['overview', 'documents', 'products', 'orders', 'payouts'].includes(initialTabParam)
      ? initialTabParam
      : 'overview'
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [commissionDraft, setCommissionDraft] = useState<string>('');
  const [commissionError, setCommissionError] = useState<string | null>(null);
  const [showAddProduct, setShowAddProduct] = useState(false);

  const detailQuery = useAdminShopDetail(shopId);
  const shopAction = useAdminShopAction();
  const docReview = useUpdateAdminShopDocumentStatus();
  const requestDocMutation = useRequestShopDocument();
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestDocType, setRequestDocType] = useState('pan_card');
  const [requestMessage, setRequestMessage] = useState('');
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestSuccess, setRequestSuccess] = useState<string | null>(null);
  const commissionMutation = useUpdateAdminCommission();
  const locationMutation = useUpdateAdminShopLocation();
  const { data: stateOptions } = useShopStates();
  const [locCity, setLocCity] = useState('');
  const [locPincode, setLocPincode] = useState('');
  const [locState, setLocState] = useState('');
  const [locLat, setLocLat] = useState<number | null>(null);
  const [locLng, setLocLng] = useState<number | null>(null);
  const [locError, setLocError] = useState<string | null>(null);
  const [locGpsBusy, setLocGpsBusy] = useState(false);
  const [locSyncedFor, setLocSyncedFor] = useState<string | null>(null);
  const { data: cityOptions } = useStateCities(locState || null);

  const detail = detailQuery.data;
  const shop = detail?.shop;

  // Sync the commission draft when the shop's rate first loads or changes
  // (render-phase adjustment — does not clobber in-progress edits on refetch).
  const [commissionSyncedFor, setCommissionSyncedFor] = useState<string | null>(null);
  const commissionKey =
    shop?.commission_rate !== undefined && shop?.commission_rate !== null
      ? String(shop.commission_rate)
      : null;
  if (commissionKey !== null && commissionSyncedFor !== commissionKey) {
    setCommissionSyncedFor(commissionKey);
    setCommissionDraft(commissionKey);
  }

  // Sync location drafts when the shop's location first loads or changes
  // (same render-phase adjustment pattern as commission above).
  const locKey = shop
    ? `${shop.id}:${shop.city ?? ''}:${shop.pincode ?? ''}:${shop.lat ?? ''}:${shop.lng ?? ''}`
    : null;
  if (shop && locKey !== null && locSyncedFor !== locKey) {
    setLocSyncedFor(locKey);
    setLocCity(shop.city ?? '');
    setLocPincode(shop.pincode ?? '');
    setLocLat(shop.lat ?? null);
    setLocLng(shop.lng ?? null);
    if (shop.state) setLocState(shop.state);
  }

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-44 animate-pulse rounded-2xl bg-slate-200/70" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200/70" />
      </div>
    );
  }

  if (detailQuery.isError || !detail || !shop) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="text-sm font-bold text-rose-700">
          {detailQuery.error instanceof Error
            ? detailQuery.error.message
            : 'Shop details could not be loaded.'}
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <Link
            href="/admin/shops"
            className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-slate-700"
          >
            Back to Shops
          </Link>
          <button
            type="button"
            onClick={() => detailQuery.refetch()}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const documents = detail.verification_documents ?? [];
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

  const handleSaveCommission = () => {
    const rate = Number(commissionDraft);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      setCommissionError('Commission rate must be between 0 and 100.');
      return;
    }
    setCommissionError(null);
    commissionMutation.mutate({ shopId: shop.id, rate });
  };

  const handleGpsLocation = async () => {
    setLocError(null);
    setLocGpsBusy(true);
    try {
      const loc = await detectShopLocationByGPS();
      setLocLat(loc.lat);
      setLocLng(loc.lng);
      if (loc.city) setLocCity(loc.city);
      if (loc.pincode) setLocPincode(loc.pincode);
      if (loc.stateName) setLocState(loc.stateName);
    } catch (err) {
      setLocError(err instanceof Error ? err.message : 'Location nahi mil payi. Dobara try karo.');
    } finally {
      setLocGpsBusy(false);
    }
  };

  const handleSaveLocation = () => {
    if (!locCity.trim()) {
      setLocError('City zaroori hai.');
      return;
    }
    if (locPincode.trim() && !/^\d{6}$/.test(locPincode.trim())) {
      setLocError('Pincode 6 digit ka hona chahiye.');
      return;
    }
    setLocError(null);
    locationMutation.mutate({
      shopId: shop.id,
      payload: {
        city: locCity.trim(),
        pincode: locPincode.trim() || null,
        lat: locLat,
        lng: locLng,
      },
    });
  };

  const handleRequestDocument = async () => {
    setRequestError(null);
    try {
      await requestDocMutation.mutateAsync({
        shopId: shop.id,
        docType: requestDocType,
        message: requestMessage.trim() || undefined,
      });
      const label =
        STANDARD_DOC_TYPES.find((d) => d.key === requestDocType)?.label ?? requestDocType;
      setRequestSuccess(`${label} requested from seller — panel popup + email bhej diya gaya hai.`);
      setRequestOpen(false);
      setRequestMessage('');
    } catch (err) {
      setRequestError(err instanceof Error ? err.message : 'Request bhejna fail ho gaya.');
    }
  };

  const handleReviewDoc = (
    doc: ShopVerificationDocument,
    status: 'approved' | 'rejected' | 'pending'
  ) => {
    if (!doc.id) return;
    docReview.mutate({ shopId: shop.id, docId: doc.id, status });
  };

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: 'overview', label: 'Overview & KYC' },
    { key: 'documents', label: 'Documents', count: detail.stats.docs_count },
    { key: 'products', label: 'Products', count: detail.stats.total_products },
    { key: 'orders', label: 'Orders', count: detail.stats.total_orders },
    { key: 'payouts', label: 'Payouts & Reviews', count: detail.payouts.length + detail.reviews.length },
  ];

  return (
    <div className="space-y-6">
      {/* Top breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={shop.status === 'pending' ? '/admin/approvals' : '/admin/shops'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {shop.status === 'pending' ? 'Back to Approvals' : 'Back to Shops'}
          </Link>
          <span className="text-xs text-slate-400">Shop ID: {shop.id.slice(0, 8)}</span>
        </div>
        <Link
          href={`/shop/${shop.id}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
        >
          View public storefront
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Hero summary card */}
      <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-xs">
        <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative flex h-24 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              {shop.photo_url ? (
                <Image src={shop.photo_url} alt={shop.name} fill unoptimized sizes="112px" className="object-cover" />
              ) : (
                <Building2 className="h-8 w-8 text-slate-300" />
              )}
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-slate-900">{shop.name}</h1>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize ${shopStatusClasses(shop.status)}`}
                >
                  {shop.status}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-500">
                {[shop.category_name, shop.city, shop.pincode].filter(Boolean).join(' · ') || 'Category/location not provided'}
                {' · '}
                Joined {new Date(shop.created_at).toLocaleDateString('en-IN')}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                {(shop.open_time || shop.close_time) && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-slate-600">
                    <Clock className="h-3 w-3" />
                    {(shop.open_time || '—').slice(0, 5)} – {(shop.close_time || '—').slice(0, 5)}
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 ${
                    shop.has_delivery
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  <Truck className="h-3 w-3" />
                  Delivery {shop.has_delivery ? 'ON' : 'OFF'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 ${
                    shop.has_pickup
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  <Store className="h-3 w-3" />
                  Pickup {shop.has_pickup ? 'ON' : 'OFF'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-amber-800">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                  {Number(detail.stats.avg_rating || shop.rating || 0).toFixed(1)} ({detail.stats.reviews_count})
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/admin/emails?shopId=${shop.id}`}
              title={`Super Admin is shop ko email bhej sakta hai (${shop.owner_email ?? 'email nahi saved'})`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-black text-white hover:bg-emerald-700"
            >
              <Mail className="h-3.5 w-3.5" />
              Shop ko email bhejo
            </Link>
            {shop.status === 'pending' && (
              <>
                <button
                  type="button"
                  disabled={shopAction.isPending}
                  onClick={() => shopAction.mutate({ shopId: shop.id, action: 'reject' })}
                  className="rounded-xl border border-rose-200 px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                >
                  Reject shop
                </button>
                <button
                  type="button"
                  disabled={shopAction.isPending}
                  onClick={() => shopAction.mutate({ shopId: shop.id, action: 'approve' })}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  Approve shop
                </button>
              </>
            )}
            {shop.status === 'approved' && (
              <button
                type="button"
                disabled={shopAction.isPending}
                onClick={() => shopAction.mutate({ shopId: shop.id, action: 'suspend' })}
                className="rounded-xl border border-rose-200 px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
              >
                Suspend shop
              </button>
            )}
            {(shop.status === 'suspended' || shop.status === 'rejected') && (
              <button
                type="button"
                disabled={shopAction.isPending}
                onClick={() => shopAction.mutate({ shopId: shop.id, action: 'approve' })}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                Approve / Reactivate
              </button>
            )}
          </div>
        </div>
      </section>

      {(shopAction.isError || docReview.isError || commissionError || commissionMutation.isError) && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {commissionError ||
            (shopAction.error instanceof Error ? shopAction.error.message : null) ||
            (docReview.error instanceof Error ? docReview.error.message : null) ||
            (commissionMutation.error instanceof Error ? commissionMutation.error.message : 'Action failed.')}
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold">Gross Revenue</span>
            <IndianRupee className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-xl font-black text-slate-900">{formatInr(detail.stats.gross_revenue)}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Commission: {formatInr(detail.stats.total_commission)}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold">Orders</span>
            <ShoppingBag className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-xl font-black text-slate-900">{detail.stats.total_orders}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {detail.stats.delivered_orders} delivered · {detail.stats.cancelled_orders} cancelled
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold">Products</span>
            <Package className="h-4 w-4 text-violet-600" />
          </div>
          <p className="mt-2 text-xl font-black text-slate-900">{detail.stats.total_products}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {detail.stats.active_products} active · {detail.stats.flagged_products} flagged
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold">KYC Documents</span>
            <FileCheck2 className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-xl font-black text-slate-900">
            {detail.stats.docs_count} / 4
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {detail.stats.verified_docs_count} approved
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold">Net Earnings</span>
            <IndianRupee className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 text-xl font-black text-slate-900">{formatInr(detail.stats.net_earnings)}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Pending payout: {formatInr(detail.stats.pending_payout)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === tab.key
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'border border-gray-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
            {typeof tab.count === 'number' && (
              <span
                className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${
                  activeTab === tab.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Shop profile & location */}
          <section className="space-y-4 rounded-2xl border border-gray-200/80 bg-white p-5">
            <h2 className="text-sm font-black text-slate-900">Business Profile &amp; Location</h2>
            <p className="text-xs leading-relaxed text-slate-600">
              {shop.description || 'No shop description provided.'}
            </p>
            <dl className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[11px] text-slate-400">Shop Phone</dt>
                <dd className="mt-0.5 font-bold text-slate-800">{shop.phone || 'Not provided'}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400">Category</dt>
                <dd className="mt-0.5 font-bold text-slate-800">{shop.category_name || 'Not assigned'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[11px] text-slate-400">Full Address</dt>
                <dd className="mt-0.5 flex flex-wrap items-center gap-2 font-bold text-slate-800">
                  <span>{fullAddress || 'Not provided'}</span>
                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                    >
                      <MapPin className="h-3 w-3" />
                      Open in Maps ({Number(shop.lat).toFixed(5)}, {Number(shop.lng).toFixed(5)})
                    </a>
                  )}
                </dd>
              </div>
              <div className="sm:col-span-2 rounded-xl border border-emerald-100 bg-emerald-50/40 p-3">
                <dt className="text-[11px] font-bold text-emerald-800">
                  Shop Location — Nearby / State list sahi karne ke liye
                </dt>
                <dd className="mt-2 space-y-2">
                  <p className="text-[11px] text-slate-500">
                    Abhi state: <span className="font-bold text-slate-800">{shop.state || 'Other / pata nahi'}</span>
                    {' '}— city/pincode sahi karte hi state auto-correct hoga.
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <select
                      value={locState}
                      onChange={(e) => setLocState(e.target.value)}
                      className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-bold text-slate-800"
                    >
                      <option value="">State chuno</option>
                      {(stateOptions ?? []).map((s) => (
                        <option key={s.state} value={s.state}>{s.state}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      list="admin-shop-city-options"
                      value={locCity}
                      onChange={(e) => setLocCity(e.target.value)}
                      placeholder="City (jaise Bhopal)"
                      className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-bold text-slate-800"
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={locPincode}
                      onChange={(e) => setLocPincode(e.target.value.replace(/\D/g, ''))}
                      placeholder="Pincode (6 digit)"
                      className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-bold text-slate-800"
                    />
                  </div>
                  <datalist id="admin-shop-city-options">
                    {(cityOptions ?? []).map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={locGpsBusy}
                      onClick={handleGpsLocation}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                    >
                      {locGpsBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <MapPin className="h-3 w-3" />}
                      GPS se location lo
                    </button>
                    <span className="text-[11px] text-slate-500">
                      {locLat != null && locLng != null
                        ? `GPS: ${locLat.toFixed(5)}, ${locLng.toFixed(5)}`
                        : 'GPS coordinates nahi hain — bina GPS shop Nearby list me peeche dikhegi.'}
                    </span>
                  </div>
                  {locError && <p className="text-[11px] font-bold text-rose-600">{locError}</p>}
                  {locationMutation.isError && (
                    <p className="text-[11px] font-bold text-rose-600">
                      {locationMutation.error instanceof Error ? locationMutation.error.message : 'Save fail ho gaya. Dobara try karo.'}
                    </p>
                  )}
                  {locationMutation.isSuccess && !locError && (
                    <p className="text-[11px] font-bold text-emerald-700">Location save ho gayi — Nearby aur state list update ho gayi.</p>
                  )}
                  <button
                    type="button"
                    disabled={locationMutation.isPending}
                    onClick={handleSaveLocation}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {locationMutation.isPending ? 'Saving…' : 'Save Location'}
                  </button>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400">Operating Hours</dt>
                <dd className="mt-0.5 font-bold text-slate-800">
                  {shop.open_time || shop.close_time
                    ? `${(shop.open_time || '—').slice(0, 5)} – ${(shop.close_time || '—').slice(0, 5)}`
                    : 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400">Commission Rate</dt>
                <dd className="mt-1 flex items-center gap-1.5">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={commissionDraft}
                    onChange={(event) => setCommissionDraft(event.target.value)}
                    className="w-20 rounded-lg border border-gray-200 px-2 py-1 text-xs font-bold text-slate-800"
                  />
                  <span className="text-slate-500">%</span>
                  <button
                    type="button"
                    disabled={commissionMutation.isPending}
                    onClick={handleSaveCommission}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Save
                  </button>
                </dd>
              </div>
            </dl>
          </section>

          {/* Owner details */}
          <section className="space-y-4 rounded-2xl border border-gray-200/80 bg-white p-5">
            <h2 className="text-sm font-black text-slate-900">Owner Account</h2>
            <div className="flex items-center gap-3">
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-slate-400">
                {shop.owner_avatar ? (
                  <Image src={shop.owner_avatar} alt="" fill unoptimized sizes="48px" className="object-cover" />
                ) : (
                  <UserIcon className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-black text-slate-900">{shop.owner_name || 'Not provided'}</p>
                <p className="truncate text-xs text-slate-500">{shop.owner_email || 'Email not provided'}</p>
              </div>
            </div>
            <dl className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[11px] text-slate-400">Owner Phone</dt>
                <dd className="mt-0.5 font-bold text-slate-800">{shop.owner_phone || 'Not provided'}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400">Account Status</dt>
                <dd className="mt-0.5 font-bold">
                  {shop.owner_is_active === false ? (
                    <span className="text-rose-600">Blocked</span>
                  ) : (
                    <span className="text-emerald-700">Active</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400">Owner Joined</dt>
                <dd className="mt-0.5 font-bold text-slate-800">
                  {shop.owner_created_at ? new Date(shop.owner_created_at).toLocaleString('en-IN') : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400">Owner ID</dt>
                <dd className="mt-0.5 break-all font-mono text-[11px] text-slate-600">{shop.owner_id || '—'}</dd>
              </div>
            </dl>
          </section>

          {/* KYC & Banking full card */}
          <section className="space-y-4 rounded-2xl border border-gray-200/80 bg-white p-5 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-black text-slate-900">KYC, Tax &amp; Banking Information</h2>
              <button
                type="button"
                onClick={() => setActiveTab('documents')}
                className="text-xs font-bold text-emerald-700 hover:underline"
              >
                Inspect {documents.length} uploaded documents &rarr;
              </button>
            </div>
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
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
            </dl>
          </section>
        </div>
      )}

      {activeTab === 'documents' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-slate-900">Uploaded KYC &amp; Store Documents</h2>
              <p className="text-xs text-slate-500">
                Click any thumbnail to zoom and inspect full resolution. Private documents use short-lived signed URLs.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-slate-600">
                {detail.stats.verified_docs_count} of {documents.length} approved
              </span>
              <button
                type="button"
                onClick={() => {
                  setRequestOpen(true);
                  setRequestError(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
              >
                <FileWarning className="h-3.5 w-3.5" />
                Request document
              </button>
            </div>
          </div>

          {requestSuccess && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {requestSuccess}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {orderedDocs.map(({ meta, doc }) => {
              const docIdx = doc ? documents.findIndex((item) => item.doc_type === doc.doc_type) : -1;

              if (!doc) {
                return (
                  <div
                    key={meta.key}
                    className="flex flex-col justify-between rounded-2xl border border-dashed border-slate-200 bg-white p-5"
                  >
                    <div className="flex h-48 flex-col items-center justify-center rounded-xl bg-slate-50 text-center text-slate-400">
                      <ShieldAlert className="h-8 w-8 text-slate-300" />
                      <p className="mt-2 text-xs font-semibold">Not uploaded yet</p>
                    </div>
                    <div className="mt-3">
                      <h3 className="text-sm font-black text-slate-800">{meta.label}</h3>
                      <p className="text-xs text-slate-400">{meta.description}</p>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={meta.key}
                  className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(docIdx >= 0 ? docIdx : 0)}
                    className="group relative flex h-56 w-full items-center justify-center overflow-hidden bg-slate-100"
                  >
                    {doc.file_url ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={doc.file_url}
                          alt={`${shop.name} - ${meta.label}`}
                          className="h-full w-full object-contain transition duration-200 group-hover:scale-105"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-slate-950/0 opacity-0 transition group-hover:bg-slate-950/35 group-hover:opacity-100">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-slate-900 shadow">
                            <ZoomIn className="h-4 w-4" />
                            Zoom &amp; inspect
                          </span>
                        </span>
                      </>
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 px-4 text-center text-amber-700">
                        <FileWarning className="h-8 w-8 text-amber-500" />
                        <p className="text-xs font-semibold">
                          {doc.preview_unavailable
                            ? 'Signed URL unavailable — check Cloudinary configuration'
                            : 'Seller needs to re-upload this document'}
                        </p>
                      </div>
                    )}
                    <span
                      className={`absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-[11px] font-bold capitalize shadow-xs ${docStatusClasses(doc.status)}`}
                    >
                      {doc.status}
                    </span>
                  </button>

                  <div className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-black text-slate-900">{meta.label}</h3>
                        <p className="text-xs text-slate-500">
                          {doc.created_at
                            ? `Uploaded ${new Date(doc.created_at).toLocaleString('en-IN')}`
                            : meta.description}
                        </p>
                      </div>
                      {doc.file_url && (
                        <a
                          href={doc.file_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Open
                        </a>
                      )}
                    </div>

                    {doc.id && (
                      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          disabled={docReview.isPending || doc.status === 'approved' || !doc.file_url}
                          onClick={() => handleReviewDoc(doc, 'approved')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={docReview.isPending || doc.status === 'rejected' || !doc.file_url}
                          onClick={() => handleReviewDoc(doc, 'rejected')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </button>
                        {doc.status !== 'pending' && (
                          <button
                            type="button"
                            disabled={docReview.isPending}
                            onClick={() => handleReviewDoc(doc, 'pending')}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Mark pending
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {activeTab === 'products' && (
        <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
            <div>
              <h2 className="text-sm font-black text-slate-900">Products</h2>
              <p className="text-[11px] text-slate-500">
                {detail.products.length} product{detail.products.length === 1 ? '' : 's'} in this shop
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddProduct((current) => !current)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              {showAddProduct ? 'Close form' : 'Add product'}
            </button>
          </div>

          {showAddProduct && (
            <div className="border-b border-gray-100 bg-slate-50/60 px-4 py-4 sm:px-5">
              <AdminShopProductForm
                shopId={shopId}
                onCancel={() => setShowAddProduct(false)}
              />
            </div>
          )}

          {detail.products.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 bg-slate-50 text-[10px] font-black uppercase text-slate-400">
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Added</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {detail.products.map((product) => (
                    <tr key={product.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                            {product.images?.[0] ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={product.images[0]} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <Package className="m-2.5 h-5 w-5 text-slate-300" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900">{product.name}</p>
                            {product.sku && <p className="text-[11px] text-slate-400">SKU: {product.sku}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{product.category_name || '—'}</td>
                      <td className="px-4 py-3">
                        <span className="font-bold text-slate-900">{formatInr(product.price)}</span>
                        {product.original_price && product.original_price > product.price && (
                          <span className="ml-1.5 text-[11px] text-slate-400 line-through">
                            {formatInr(product.original_price)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-700">{product.stock_count}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                            product.is_flagged
                              ? 'bg-rose-50 text-rose-700'
                              : product.is_active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {product.is_flagged ? 'Flagged' : product.status || (product.is_active ? 'Active' : 'Inactive')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(product.created_at).toLocaleDateString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="p-10 text-center text-sm text-slate-500">No products listed by this shop yet.</p>
          )}
        </section>
      )}

      {activeTab === 'orders' && (
        <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white">
          {detail.recent_orders.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 bg-slate-50 text-[10px] font-black uppercase text-slate-400">
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Subtotal</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {detail.recent_orders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{order.shopper_name || 'Customer'}</p>
                        <p className="text-[11px] text-slate-400">{order.shopper_phone || order.shopper_email || '—'}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {order.item_count} item{order.item_count === 1 ? '' : 's'}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">{formatInr(order.shop_subtotal)}</td>
                      <td className="px-4 py-3 capitalize text-slate-600">
                        {order.payment_method} · {order.payment_status}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold capitalize text-slate-700">
                          {order.status.replaceAll('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(order.created_at).toLocaleDateString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="p-10 text-center text-sm text-slate-500">No orders placed for this shop yet.</p>
          )}
        </section>
      )}

      {activeTab === 'payouts' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white">
            <div className="border-b border-gray-100 px-5 py-3.5">
              <h2 className="text-sm font-black text-slate-900">Payouts History</h2>
            </div>
            {detail.payouts.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-black uppercase text-slate-400">
                      <th className="px-4 py-2.5">Gross</th>
                      <th className="px-4 py-2.5">Comm.</th>
                      <th className="px-4 py-2.5">Net</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {detail.payouts.map((payout) => (
                      <tr key={payout.id}>
                        <td className="px-4 py-2.5 font-semibold">{formatInr(payout.amount)}</td>
                        <td className="px-4 py-2.5 text-rose-600">-{formatInr(payout.commission)}</td>
                        <td className="px-4 py-2.5 font-bold text-emerald-700">{formatInr(payout.net)}</td>
                        <td className="px-4 py-2.5 capitalize">{payout.status}</td>
                        <td className="px-4 py-2.5 text-slate-500">
                          {new Date(payout.processed_at || payout.created_at).toLocaleDateString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="p-8 text-center text-xs text-slate-500">No payouts recorded yet.</p>
            )}
          </section>

          <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white">
            <div className="border-b border-gray-100 px-5 py-3.5">
              <h2 className="text-sm font-black text-slate-900">Customer Reviews</h2>
            </div>
            {detail.reviews.length ? (
              <ul className="divide-y divide-gray-100">
                {detail.reviews.map((review) => (
                  <li key={review.id} className="space-y-1 p-4 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800">{review.user_name || 'Customer'}</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-bold text-amber-800">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                        {review.rating}
                      </span>
                    </div>
                    {review.product_name && (
                      <p className="text-[11px] font-medium text-slate-400">On: {review.product_name}</p>
                    )}
                    <p className="text-slate-600">{review.comment || 'No comment text.'}</p>
                    <p className="text-[10px] text-slate-400">
                      {new Date(review.created_at).toLocaleDateString('en-IN')}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-8 text-center text-xs text-slate-500">No customer reviews yet.</p>
            )}
          </section>
        </div>
      )}

      {requestOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs" role="dialog" aria-modal="true">
          <div className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-2xl">
            <div>
              <h3 className="text-base font-black text-slate-900">Request document from seller</h3>
              <p className="mt-1 text-xs text-slate-500">
                Seller ko seller panel me popup dikhega aur email jayega. Upload karte hi
                document yahan review ke liye aa jayega. Approved shops ke liye bhi kaam karega.
              </p>
            </div>
            <div>
              <label htmlFor="request-doc-type" className="mb-1.5 block text-[11px] font-bold text-slate-500">
                Document
              </label>
              <select
                id="request-doc-type"
                value={requestDocType}
                onChange={(e) => setRequestDocType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
              >
                {STANDARD_DOC_TYPES.map((doc) => {
                  const current = docMap.get(doc.key);
                  return (
                    <option key={doc.key} value={doc.key}>
                      {doc.label}
                      {current ? ` — current: ${current.status}` : ' — not uploaded yet'}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label htmlFor="request-doc-message" className="mb-1.5 block text-[11px] font-bold text-slate-500">
                Note for seller (optional)
              </label>
              <textarea
                id="request-doc-message"
                value={requestMessage}
                onChange={(e) => setRequestMessage(e.target.value)}
                rows={3}
                placeholder="e.g. PAN card photo blurry hai, clear photo upload karein"
                className="w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-800 outline-none placeholder:text-slate-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
            {requestError && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700">
                {requestError}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRequestOpen(false)}
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleRequestDocument()}
                disabled={requestDocMutation.isPending}
                className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black text-white hover:bg-emerald-700 transition disabled:opacity-60"
              >
                {requestDocMutation.isPending ? 'Sending…' : 'Send request'}
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminDocumentLightbox
        documents={documents}
        activeIndex={lightboxIndex}
        shopName={shop.name}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
        onReview={handleReviewDoc}
        isUpdating={docReview.isPending}
      />
    </div>
  );
}
