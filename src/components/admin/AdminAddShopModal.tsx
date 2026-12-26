'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Building2,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Package,
  Store,
  X,
} from 'lucide-react';
import { useAdminCategories, useCreateAdminShop } from '@/lib/hooks/useAdmin';
import { uploadAdminStorefrontImage } from '@/lib/api/storefront';
import type { Product, Shop } from '@/lib/api/types';
import AdminShopProductForm from './AdminShopProductForm';

interface AdminAddShopModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (shop: Shop) => void;
}

/**
 * "Add shop" flow for the super admin. Creates a shop directly — no verification
 * queue, no KYC, every field optional — then lets the admin immediately add
 * products to that same shop before closing.
 */
function AdminAddShopModalInner({ onClose, onCreated }: Omit<AdminAddShopModalProps, 'open'>) {
  const categoriesQuery = useAdminCategories();
  const createShop = useCreateAdminShop();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<'shop' | 'products'>('shop');
  const [createdShop, setCreatedShop] = useState<Shop | null>(null);
  const [addedProducts, setAddedProducts] = useState<Product[]>([]);

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categories = categoriesQuery.data ?? [];

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const resetShopForm = () => {
    setName('');
    setCategoryId('');
    setOwnerEmail('');
    setPhone('');
    setCity('');
    setPincode('');
    setAddress('');
    setDescription('');
    clearImage();
    setError(null);
  };

  const handleClose = () => {
    if (createShop.isPending) return;
    if (step === 'shop') {
      resetShopForm();
      onClose();
      return;
    }
    // Leaving the products step discards the draft form state.
    setStep('shop');
    setCreatedShop(null);
    setAddedProducts([]);
    resetShopForm();
    onClose();
  };

  const handlePickImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0] ?? null;
    event.currentTarget.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPEG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5MB or smaller.');
      return;
    }
    setError(null);
    setImageFile(file);
    setImagePreview((previous) => {
      if (previous?.startsWith('blob:')) URL.revokeObjectURL(previous);
      return URL.createObjectURL(file);
    });
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview((previous) => {
      if (previous?.startsWith('blob:')) URL.revokeObjectURL(previous);
      return null;
    });
  };

  const handleCreateShop = async (event: React.SyntheticEvent) => {
    event.preventDefault();
    setError(null);

    if (isUploadingImage) {
      setError('Wait for the shop image to finish uploading.');
      return;
    }

    let photoUrl: string | undefined;
    if (imageFile) {
      setIsUploadingImage(true);
      try {
        const uploaded = await uploadAdminStorefrontImage(imageFile);
        photoUrl = uploaded.url;
      } catch (uploadError) {
        setError(uploadError instanceof Error ? uploadError.message : 'Shop image upload failed.');
        setIsUploadingImage(false);
        return;
      }
      setIsUploadingImage(false);
    }

    try {
      const shop = await createShop.mutateAsync({
        name: name.trim() || undefined,
        category_id: categoryId || undefined,
        owner_email: ownerEmail.trim() || undefined,
        phone: phone.trim() || undefined,
        city: city.trim() || undefined,
        pincode: pincode.trim() || undefined,
        address: address.trim() || undefined,
        description: description.trim() || undefined,
        photo_url: photoUrl,
      });
      setCreatedShop(shop);
      setStep('products');
      onCreated?.(shop);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Shop could not be created.');
    }
  };

  const inputClass =
    'w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-emerald-500 disabled:bg-gray-50';
  const labelClass = 'mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-400';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Add shop"
      onClick={handleClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              {step === 'shop' ? <Building2 className="h-5 w-5" /> : <Package className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">
                {step === 'shop' ? 'Add shop' : 'Add products'}
              </h2>
              <p className="text-[11px] text-slate-500">
                {step === 'shop'
                  ? 'Creates a live shop instantly — no verification, no KYC. Every field is optional.'
                  : 'Add products to the shop you just created. All fields are optional.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {step === 'shop' ? (
            <form onSubmit={handleCreateShop} className="space-y-4">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-gray-300 bg-slate-50 text-slate-400 transition hover:border-emerald-400 hover:text-emerald-600"
                  aria-label="Upload shop image"
                >
                  {imagePreview ? (
                    <Image src={imagePreview} alt="" fill unoptimized sizes="96px" className="object-cover" />
                  ) : (
                    <ImagePlus className="h-6 w-6" />
                  )}
                </button>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-700">Shop image</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Optional · JPEG, PNG or WebP · max 5MB
                  </p>
                  {imagePreview && (
                    <button
                      type="button"
                      onClick={clearImage}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline"
                    >
                      <X className="h-3 w-3" /> Remove
                    </button>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePickImage}
                  className="hidden"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="admin-shop-name" className={labelClass}>
                    Shop name <span className="font-normal text-slate-300">(optional)</span>
                  </label>
                  <input
                    id="admin-shop-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Rewa General Store"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="admin-shop-category" className={labelClass}>
                    Category <span className="font-normal text-slate-300">(optional)</span>
                  </label>
                  <select
                    id="admin-shop-category"
                    value={categoryId}
                    onChange={(event) => setCategoryId(event.target.value)}
                    className={inputClass}
                  >
                    <option value="">No category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="admin-shop-owner-email" className={labelClass}>
                    Owner email <span className="font-normal text-slate-300">(optional)</span>
                  </label>
                  <input
                    id="admin-shop-owner-email"
                    type="email"
                    value={ownerEmail}
                    onChange={(event) => setOwnerEmail(event.target.value)}
                    placeholder="owner@example.com"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="admin-shop-phone" className={labelClass}>
                    Phone <span className="font-normal text-slate-300">(optional)</span>
                  </label>
                  <input
                    id="admin-shop-phone"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="98765 43210"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="admin-shop-city" className={labelClass}>
                    City <span className="font-normal text-slate-300">(optional)</span>
                  </label>
                  <input
                    id="admin-shop-city"
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    placeholder="Rewa"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="admin-shop-pincode" className={labelClass}>
                    Pincode <span className="font-normal text-slate-300">(optional)</span>
                  </label>
                  <input
                    id="admin-shop-pincode"
                    value={pincode}
                    onChange={(event) => setPincode(event.target.value)}
                    placeholder="486001"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="admin-shop-address" className={labelClass}>
                    Address <span className="font-normal text-slate-300">(optional)</span>
                  </label>
                  <input
                    id="admin-shop-address"
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                    placeholder="Shop no, street, area"
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="admin-shop-description" className={labelClass}>
                    Description <span className="font-normal text-slate-300">(optional)</span>
                  </label>
                  <textarea
                    id="admin-shop-description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    rows={2}
                    placeholder="What does this shop sell?"
                    className={`${inputClass} resize-none`}
                  />
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
                >
                  {error}
                </p>
              )}
            </form>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white text-emerald-700">
                  {createdShop?.photo_url ? (
                    <Image
                      src={createdShop.photo_url}
                      alt=""
                      fill
                      unoptimized
                      sizes="40px"
                      className="object-cover"
                    />
                  ) : (
                    <Store className="h-5 w-5" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-sm font-black text-slate-900">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span className="truncate">{createdShop?.name}</span>
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    Live now · no verification needed
                  </p>
                </div>
                <Link
                  href={`/admin/shops/${createdShop?.id}`}
                  className="shrink-0 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                >
                  View shop
                </Link>
              </div>

              <AdminShopProductForm
                shopId={createdShop?.id ?? ''}
                onCreated={(product) => setAddedProducts((current) => [product, ...current])}
              />

              {addedProducts.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Added in this session ({addedProducts.length})
                  </p>
                  <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-slate-50/60">
                    {addedProducts.map((product) => (
                      <li key={product.id} className="flex items-center gap-3 px-3 py-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white text-slate-400">
                          {product.images?.[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={product.images[0]} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <Package className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-800">{product.name}</p>
                          <p className="text-[11px] text-slate-400">
                            {product.category_name || 'No category'} · ₹
                            {Number(product.price || 0).toLocaleString('en-IN')}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-slate-50/70 px-5 py-3.5 sm:px-6">
          {step === 'shop' ? (
            <>
              <p className="text-[11px] text-slate-400">
                The shop goes live immediately with status “approved”.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={createShop.isPending}
                  className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreateShop}
                  disabled={createShop.isPending || isUploadingImage}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  {(createShop.isPending || isUploadingImage) && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Create shop
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-[11px] text-slate-400">
                {addedProducts.length} product{addedProducts.length === 1 ? '' : 's'} added to{' '}
                {createdShop?.name}.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
              >
                Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Wrapper mounts the inner form only while open, so every reopen starts a
 * fresh flow (no stale shop details or products from the previous session).
 */
export default function AdminAddShopModal({ open, onClose, onCreated }: AdminAddShopModalProps) {
  if (!open) return null;
  return <AdminAddShopModalInner onClose={onClose} onCreated={onCreated} />;
}
