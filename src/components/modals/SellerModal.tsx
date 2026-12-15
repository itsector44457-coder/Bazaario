'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { X, Store, Sparkles, CheckCircle2, ArrowRight, AlertCircle } from 'lucide-react';
import { useCreateProduct } from '@/lib/hooks/useProducts';
import { useAuthStore } from '@/lib/store/authStore';

interface SellerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProductCreated?: () => void;
}

export default function SellerModal({ isOpen, onClose, onProductCreated }: SellerModalProps) {
  const { user, isAuthenticated } = useAuthStore();
  const createProduct = useCreateProduct();

  const [formData, setFormData] = useState({
    name: '',
    category: 'grocery',
    price: '',
    stockCount: '25',
    description: '',
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
  });
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const isSeller = isAuthenticated && user?.role === 'seller';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    try {
      await createProduct.mutateAsync({
        name: formData.name.trim(),
        category: formData.category,
        price: Number(formData.price),
        stock_count: Number(formData.stockCount) || 10,
        description: formData.description.trim(),
        images: formData.imageUrl ? [formData.imageUrl] : [],
      });

      setSuccessMessage('Your product is now LIVE in PostgreSQL and visible on Bazaario!');
      onProductCreated?.();
      setTimeout(() => {
        setSuccessMessage('');
        onClose();
      }, 1600);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to create product. Make sure your shop is approved.'
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-xs" onClick={onClose} />

      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-emerald-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#084c37] text-white flex items-center justify-center">
              <Store className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-base">Sell on Bazaario</h3>
              <p className="text-xs text-gray-500">Reach thousands of nearby shoppers with same-day delivery</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isSeller ? (
          <div className="p-7 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#059669] flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-gray-900 text-base">Launch your local storefront</h4>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Register your shop or sign in as a Seller to publish products directly into the live catalog.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2 justify-center">
              <Link
                href="/seller-registration"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 bg-[#059669] text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-[#047857]"
              >
                Register Your Shop <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/login?role=seller"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 border border-gray-200 text-gray-700 px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-gray-50"
              >
                Seller Sign In
              </Link>
            </div>
          </div>
        ) : successMessage ? (
          <div className="p-8 flex flex-col items-center text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 animate-bounce" />
            <h4 className="font-bold text-gray-900 text-lg">Product Listed Successfully!</h4>
            <p className="text-xs text-gray-500 max-w-xs">{successMessage}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {errorMessage && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Product Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Organic Alphonso Mangoes 1 Dozen"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full text-xs sm:text-sm border border-gray-200 rounded-xl p-2.5 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Category *</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full text-xs sm:text-sm border border-gray-200 rounded-xl p-2.5 focus:outline-none focus:border-emerald-600 bg-white"
                >
                  <option value="grocery">Grocery</option>
                  <option value="fashion">Fashion</option>
                  <option value="electronics">Electronics</option>
                  <option value="home">Home</option>
                  <option value="health">Health</option>
                  <option value="sports">Sports</option>
                  <option value="food">Food</option>
                  <option value="books">Books</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Price (₹) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="499"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="w-full text-xs sm:text-sm border border-gray-200 rounded-xl p-2.5 focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Stock Count</label>
                <input
                  type="number"
                  min="0"
                  value={formData.stockCount}
                  onChange={(e) => setFormData({ ...formData, stockCount: e.target.value })}
                  className="w-full text-xs sm:text-sm border border-gray-200 rounded-xl p-2.5 focus:outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Image URL</label>
                <input
                  type="url"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  className="w-full text-xs sm:text-sm border border-gray-200 rounded-xl p-2.5 focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Description</label>
              <textarea
                rows={2}
                placeholder="Describe features, quality, warranty..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full text-xs sm:text-sm border border-gray-200 rounded-xl p-2.5 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <Link
                href="/seller-add-product"
                onClick={onClose}
                className="text-xs font-bold text-[#059669] hover:underline"
              >
                Open Full Editor →
              </Link>
              <button
                type="submit"
                disabled={createProduct.isPending}
                className="bg-[#059669] hover:bg-[#047857] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition disabled:opacity-60 cursor-pointer"
              >
                {createProduct.isPending ? 'Publishing...' : 'Publish Product'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
