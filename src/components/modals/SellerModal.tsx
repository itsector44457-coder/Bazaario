'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  FileCheck2,
  LayoutDashboard,
  MapPin,
  PackagePlus,
  ShieldCheck,
  Store,
  Wallet,
  X,
} from 'lucide-react';
import { useCreateProduct } from '@/lib/hooks/useProducts';
import { useCategories } from '@/lib/hooks/useCategories';
import { useAuthStore } from '@/lib/store/authStore';

interface SellerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProductCreated?: () => void;
}

const BENEFITS = [
  {
    icon: MapPin,
    title: 'Local discovery',
    description: 'Reach nearby shoppers browsing your category.',
    tint: 'bg-emerald-50 text-emerald-700',
  },
  {
    icon: ShieldCheck,
    title: 'Verified storefront',
    description: 'Build trust with quick KYC review & live badge.',
    tint: 'bg-sky-50 text-sky-700',
  },
  {
    icon: Wallet,
    title: 'Direct payouts',
    description: 'Track orders, earnings & bank settlements easily.',
    tint: 'bg-amber-50 text-amber-700',
  },
];

const STEPS = [
  { step: '1', label: 'Create account & verify email' },
  { step: '2', label: 'Upload shop & KYC documents' },
  { step: '3', label: 'Get approved & start selling' },
];

const REQUIRED_DOCS = ['Shop front photo', 'PAN card', 'Aadhaar card', 'Bank proof'];

export default function SellerModal({ isOpen, onClose, onProductCreated }: SellerModalProps) {
  const { user, isAuthenticated } = useAuthStore();
  const createProduct = useCreateProduct();
  const { data: apiCategories } = useCategories();

  const categoryOptions = useMemo(() => {
    if (apiCategories && apiCategories.length > 0) {
      return apiCategories.map((c) => ({
        value: c.slug || c.id,
        label: c.name,
      }));
    }
    return [
      { value: 'electronics', label: 'Electronics' },
      { value: 'fashion', label: 'Fashion' },
    ];
  }, [apiCategories]);

  const [formData, setFormData] = useState({
    name: '',
    category: '',
    price: '',
    stockCount: '10',
    description: '',
    imageUrl: '',
  });
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const selectedCategory = formData.category || categoryOptions[0]?.value || '';

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isSeller = isAuthenticated && user?.role === 'seller';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    try {
      await createProduct.mutateAsync({
        name: formData.name.trim(),
        category: selectedCategory,
        price: Number(formData.price),
        stock_count: Number(formData.stockCount) || 0,
        description: formData.description.trim(),
        images: formData.imageUrl.trim() ? [formData.imageUrl.trim()] : [],
      });

      setSuccessMessage('Your product is now live and visible to shoppers on Bazaario.');
      onProductCreated?.();
      setFormData({
        name: '',
        category: '',
        price: '',
        stockCount: '10',
        description: '',
        imageUrl: '',
      });
      setTimeout(() => {
        setSuccessMessage('');
        onClose();
      }, 1500);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to create product. Make sure your shop is approved.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="seller-modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Panel (bottom sheet on mobile, centered card on desktop) */}
      <div className="relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-slate-200/80 bg-white shadow-2xl">
        {/* Brand Header */}
        <div className="relative shrink-0 overflow-hidden bg-[#042d1f] px-5 py-5 sm:px-6 sm:py-6 text-white">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-400/20 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-10 left-1/3 h-28 w-28 rounded-full bg-amber-400/15 blur-2xl" />

          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 ring-1 ring-emerald-300/30 text-emerald-200">
                {isSeller ? <PackagePlus className="h-5 w-5" /> : <Store className="h-5 w-5" />}
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                  <BadgeCheck className="h-3 w-3" />
                  {isSeller ? 'Seller Quick Add' : 'Bazaario for Business'}
                </div>
                <h3
                  id="seller-modal-title"
                  className="text-lg sm:text-xl font-black tracking-tight text-white"
                >
                  {isSeller ? 'Add a new product' : 'Register your shop on Bazaario'}
                </h3>
                <p className="text-xs text-emerald-100/80 leading-relaxed max-w-sm">
                  {isSeller
                    ? 'Publish an item directly to your live storefront catalog.'
                    : 'Bring your neighbourhood store online and start receiving local orders.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close popup"
              className="rounded-xl p-1.5 text-emerald-100/80 transition hover:bg-white/10 hover:text-white cursor-pointer shrink-0"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto">
          {!isSeller ? (
            <div className="p-5 sm:p-6 space-y-5">
              {/* Benefits Grid */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {BENEFITS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 space-y-2"
                    >
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${item.tint}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">{item.title}</p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 3-Step Onboarding Strip */}
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 space-y-3">
                <p className="text-[11px] font-black uppercase tracking-wider text-emerald-800">
                  How onboarding works
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {STEPS.map((item) => (
                    <div key={item.step} className="flex items-start gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-black text-white shadow-xs">
                        {item.step}
                      </span>
                      <span className="text-xs font-semibold text-slate-700 leading-snug pt-0.5">
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Required Docs Checklist */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <FileCheck2 className="h-4 w-4 text-emerald-600" />
                  <span>Keep these ready for quick verification:</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {REQUIRED_DOCS.map((doc) => (
                    <span
                      key={doc}
                      className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                    >
                      {doc}
                    </span>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <Link
                    href="/seller/register"
                    onClick={onClose}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#059669] px-5 py-3 text-xs sm:text-sm font-extrabold text-white shadow-sm transition hover:bg-[#047857] active:scale-[0.99]"
                  >
                    <span>Register Your Shop</span>
                    <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                  </Link>
                  <Link
                    href="/seller/login"
                    onClick={onClose}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-xs sm:text-sm font-bold text-slate-800 transition hover:bg-slate-50 active:scale-[0.99]"
                  >
                    Seller Sign In
                  </Link>
                </div>
                <p className="text-center text-[11px] text-slate-500">
                  By continuing, you agree to our{' '}
                  <Link
                    href="/terms-and-conditions"
                    onClick={onClose}
                    className="font-semibold text-emerald-700 hover:underline"
                  >
                    Terms &amp; Conditions
                  </Link>{' '}
                  and{' '}
                  <Link
                    href="/privacy-policy"
                    onClick={onClose}
                    className="font-semibold text-emerald-700 hover:underline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
              </div>
            </div>
          ) : successMessage ? (
            <div className="p-8 sm:p-10 flex flex-col items-center text-center space-y-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h4 className="font-black text-slate-900 text-lg">Product Listed!</h4>
              <p className="text-xs text-slate-500 max-w-xs leading-relaxed">{successMessage}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Wireless Bluetooth Headphones"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full text-xs sm:text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    Category *
                  </label>
                  <select
                    required
                    value={selectedCategory}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition"
                  >
                    {categoryOptions.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="499"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    Stock Count
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.stockCount}
                    onChange={(e) => setFormData({ ...formData, stockCount: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    Image URL (optional)
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    className="w-full text-xs sm:text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe features, quality, warranty..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full text-xs sm:text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-3">
                  <Link
                    href="/seller/add-product"
                    onClick={onClose}
                    className="text-xs font-bold text-[#059669] hover:underline"
                  >
                    Open Full Editor →
                  </Link>
                  <Link
                    href="/seller/dashboard"
                    onClick={onClose}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    Dashboard
                  </Link>
                </div>
                <button
                  type="submit"
                  disabled={createProduct.isPending}
                  className="bg-[#059669] hover:bg-[#047857] text-white px-5 py-2.5 rounded-xl text-xs font-extrabold transition shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {createProduct.isPending ? 'Publishing...' : 'Publish Product'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
