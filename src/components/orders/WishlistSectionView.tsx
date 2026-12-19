'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, Package, ShoppingCart, Trash2 } from 'lucide-react';
import { useMarketplaceCart } from '@/lib/hooks/useCart';
import { useRemoveWishlist, useWishlist } from '@/lib/hooks/useWishlist';
import { useAuthStore } from '@/lib/store/authStore';
import type { Product } from '@/lib/api/types';

function formatCurrency(value: number) {
  return `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export default function WishlistSectionView({ className = '' }: { className?: string }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const wishlist = useWishlist();
  const removeItem = useRemoveWishlist();
  const cart = useMarketplaceCart();

  const items = wishlist.data ?? [];
  const totalValue = items.reduce((sum, item) => sum + Number(item.price ?? 0), 0);
  const inStockCount = items.filter((item) => item.in_stock).length;

  if (!isAuthenticated) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center space-y-3">
        <h2 className="text-xl font-extrabold text-gray-900">Sign in to view your wishlist</h2>
        <Link
          href="/login"
          className="inline-flex items-center px-6 py-2.5 rounded-xl bg-[#059669] text-white text-xs font-bold hover:bg-[#047857]"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">Wishlist</h1>
        <p className="text-xs text-gray-500 mt-1 font-medium">
          Saved products sync to your account and stay available across devices.
        </p>
      </header>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Saved products', value: items.length.toLocaleString('en-IN') },
          { label: 'In stock now', value: inStockCount.toLocaleString('en-IN') },
          { label: 'Wishlist value', value: formatCurrency(totalValue) },
          { label: 'Shops covered', value: new Set(items.map((item) => item.shop_id)).size.toString() },
        ].map((metric) => (
          <article key={metric.label} className="bg-white rounded-2xl border border-gray-100 p-4">
            <p className="text-[11px] font-bold text-gray-400">{metric.label}</p>
            <p className="mt-1 text-xl font-black text-gray-950">{metric.value}</p>
          </article>
        ))}
      </section>

      {wishlist.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-44 rounded-3xl bg-white border border-gray-100 animate-pulse" />
          ))}
        </div>
      ) : wishlist.isError ? (
        <div role="alert" className="bg-white rounded-3xl border border-rose-100 p-8 text-center text-sm text-rose-700">
          <p>{wishlist.error instanceof Error ? wishlist.error.message : 'Wishlist could not be loaded.'}</p>
          <button type="button" onClick={() => wishlist.refetch()} className="mt-2 font-bold underline">Try again</button>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 text-gray-500">
          <Heart className="w-6 h-6 mx-auto text-gray-300" aria-hidden="true" />
          <p className="font-bold text-sm text-gray-800 mt-3">Your wishlist is empty.</p>
          <p className="text-xs text-gray-400 mt-1">Tap the heart on any product to save it here.</p>
          <Link href="/deals" className="inline-flex mt-4 px-5 py-2 rounded-xl bg-[#059669] text-white text-xs font-bold">
            Browse deals
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((item: Product) => (
            <article key={item.id} className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-2xs flex">
              <Link href={`/product?id=${encodeURIComponent(item.id)}`} className="relative w-24 shrink-0 bg-[#edf5f0] flex items-center justify-center">
                {item.images?.[0] ? (
                  <Image
                    src={item.images[0]}
                    alt={item.name}
                    fill
                    unoptimized
                    sizes="96px"
                    className="object-cover"
                  />
                ) : (
                  <Package className="w-7 h-7 text-emerald-700/30" aria-hidden="true" />
                )}
              </Link>
              <div className="flex-1 min-w-0 p-3.5 flex flex-col">
                <Link href={`/product?id=${encodeURIComponent(item.id)}`} className="text-xs font-extrabold text-gray-950 line-clamp-2 hover:text-emerald-700">
                  {item.name}
                </Link>
                <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                  {item.shop_name ?? 'Bazaario shop'} · {item.category_name ?? 'Marketplace'}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-sm font-black text-gray-950">{formatCurrency(Number(item.price))}</span>
                  {item.original_price ? (
                    <span className="text-[11px] text-gray-400 line-through">{formatCurrency(Number(item.original_price))}</span>
                  ) : null}
                  {!item.in_stock && (
                    <span className="text-[10px] font-bold rounded-full bg-rose-50 text-rose-600 px-2 py-0.5">Out of stock</span>
                  )}
                </div>
                <div className="mt-auto pt-3 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!item.in_stock}
                    onClick={() =>
                      cart.addItem({
                        product_id: item.id,
                        quantity: 1,
                        name: item.name,
                        price: Number(item.price),
                        original_price: item.original_price ? Number(item.original_price) : undefined,
                        image: item.images?.[0],
                        shop_id: item.shop_id,
                        shop_name: item.shop_name,
                      })
                    }
                    className="flex-1 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-50 text-white text-[11px] font-bold px-3 py-2 flex items-center justify-center gap-1.5 transition"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    Add to cart
                  </button>
                  <button
                    type="button"
                    disabled={removeItem.isPending}
                    onClick={() => removeItem.mutate(item.id)}
                    className="rounded-xl border border-gray-200 text-gray-500 hover:text-rose-600 hover:border-rose-200 p-2 transition disabled:opacity-50"
                    aria-label={`Remove ${item.name} from wishlist`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
