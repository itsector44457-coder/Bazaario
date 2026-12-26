'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { ImagePlus, Loader2, Package, X } from 'lucide-react';
import { useAdminCategories, useCreateAdminShopProduct } from '@/lib/hooks/useAdmin';
import { uploadAdminStorefrontImage } from '@/lib/api/storefront';
import type { Product } from '@/lib/api/types';

interface AdminShopProductFormProps {
  shopId: string;
  /** Called after a product is created successfully. */
  onCreated?: (product: Product) => void;
  /** Optional cancel handler (used when rendered inside a modal). */
  onCancel?: () => void;
  submitLabel?: string;
}

/**
 * Add a product straight to a shop. Every field is optional — the backend fills
 * sensible defaults (name "New Product", price 0, stock 0) so an admin can save
 * a bare listing in seconds and enrich it later.
 */
export default function AdminShopProductForm({
  shopId,
  onCreated,
  onCancel,
  submitLabel = 'Add product',
}: AdminShopProductFormProps) {
  const categoriesQuery = useAdminCategories();
  const createProduct = useCreateAdminShopProduct();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState<string | null>(null);

  const categories = categoriesQuery.data ?? [];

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

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setJustAdded(null);

    if (isUploadingImage) {
      setError('Wait for the image to finish uploading.');
      return;
    }

    let imageUrl: string | undefined;
    if (imageFile) {
      setIsUploadingImage(true);
      try {
        const uploaded = await uploadAdminStorefrontImage(imageFile);
        imageUrl = uploaded.url;
      } catch (uploadError) {
        setError(uploadError instanceof Error ? uploadError.message : 'Image upload failed.');
        setIsUploadingImage(false);
        return;
      }
      setIsUploadingImage(false);
    }

    try {
      const product = await createProduct.mutateAsync({
        shopId,
        data: {
          name: name.trim() || undefined,
          category_id: categoryId || undefined,
          price: price === '' ? undefined : Number(price),
          stock_count: stock === '' ? undefined : Number(stock),
          description: description.trim() || undefined,
          images: imageUrl ? [imageUrl] : [],
        },
      });
      setJustAdded(product.name || 'Product');
      setName('');
      setCategoryId('');
      setPrice('');
      setStock('');
      setDescription('');
      clearImage();
      onCreated?.(product);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Product could not be added.');
    }
  };

  const inputClass =
    'w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-emerald-500 disabled:bg-gray-50';
  const labelClass = 'mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-400';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-gray-300 bg-slate-50 text-slate-400 transition hover:border-emerald-400 hover:text-emerald-600"
          aria-label="Upload product image"
        >
          {imagePreview ? (
            <Image src={imagePreview} alt="" fill unoptimized sizes="80px" className="object-cover" />
          ) : (
            <ImagePlus className="h-5 w-5" />
          )}
        </button>
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-700">Product image</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Optional · JPEG, PNG or WebP · max 5MB</p>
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

      <div>
        <label htmlFor="admin-product-name" className={labelClass}>
          Product name <span className="font-normal text-slate-300">(optional)</span>
        </label>
        <input
          id="admin-product-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Fresh Paneer 200g"
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="admin-product-category" className={labelClass}>
            Category <span className="font-normal text-slate-300">(optional)</span>
          </label>
          <select
            id="admin-product-category"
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
          <label htmlFor="admin-product-stock" className={labelClass}>
            Stock <span className="font-normal text-slate-300">(optional)</span>
          </label>
          <input
            id="admin-product-stock"
            type="number"
            min="0"
            value={stock}
            onChange={(event) => setStock(event.target.value)}
            placeholder="0"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="admin-product-price" className={labelClass}>
          Price (₹) <span className="font-normal text-slate-300">(optional)</span>
        </label>
        <input
          id="admin-product-price"
          type="number"
          min="0"
          step="0.01"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          placeholder="0"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="admin-product-description" className={labelClass}>
          Description <span className="font-normal text-slate-300">(optional)</span>
        </label>
        <textarea
          id="admin-product-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={2}
          placeholder="Short product details"
          className={`${inputClass} resize-none`}
        />
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {error}
        </p>
      )}

      {justAdded && (
        <p className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
          <Package className="h-3.5 w-3.5" /> {justAdded} added to this shop.
        </p>
      )}

      <div className="flex items-center justify-end gap-2 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
          >
            Close
          </button>
        )}
        <button
          type="submit"
          disabled={createProduct.isPending || isUploadingImage}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {(createProduct.isPending || isUploadingImage) && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
