'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { MessageSquare, Store } from 'lucide-react';
import { useOrders } from '@/lib/hooks/useOrders';
import { useAuthStore } from '@/lib/store/authStore';

function formatCurrency(value: number) {
  return `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

interface ShopRecord {
  shopId: string;
  shopName: string;
  ordersCount: number;
  itemsCount: number;
  totalSpend: number;
  lastOrderAt: string;
  liveOrders: number;
}

export default function FollowedShopsSectionView({ className = '' }: { className?: string }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const ordersQuery = useOrders(1);

  const shops = useMemo<ShopRecord[]>(() => {
    const map = new Map<string, ShopRecord>();
    for (const order of ordersQuery.data?.orders ?? []) {
      for (const item of order.items ?? []) {
        if (!item.shop_id) continue;
        const existing = map.get(item.shop_id) ?? {
          shopId: item.shop_id,
          shopName: item.shop_name ?? 'Bazaario shop',
          ordersCount: 0,
          itemsCount: 0,
          totalSpend: 0,
          lastOrderAt: order.created_at,
          liveOrders: 0,
        };
        existing.ordersCount += 1;
        existing.itemsCount += item.quantity ?? 1;
        existing.totalSpend += Number(item.price) * (item.quantity ?? 1);
        if (new Date(order.created_at) > new Date(existing.lastOrderAt)) {
          existing.lastOrderAt = order.created_at;
        }
        if (order.status !== 'delivered' && order.status !== 'cancelled') existing.liveOrders += 1;
        map.set(item.shop_id, existing);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalSpend - a.totalSpend);
  }, [ordersQuery.data]);

  if (!isAuthenticated) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center space-y-3">
        <h2 className="text-xl font-extrabold text-gray-900">Sign in to see your shops</h2>
        <Link href="/login" className="inline-flex items-center px-6 py-2.5 rounded-xl bg-[#059669] text-white text-xs font-bold">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      <header>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">Your shops</h1>
        <p className="text-xs text-gray-500 mt-1 font-medium">
          Real shop records built from your order history — reordered by lifetime spend.
        </p>
      </header>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Shops ordered from', value: shops.length.toString() },
          { label: 'Orders placed', value: shops.reduce((sum, shop) => sum + shop.ordersCount, 0).toString() },
          { label: 'Lifetime spend', value: formatCurrency(shops.reduce((sum, shop) => sum + shop.totalSpend, 0)) },
          { label: 'Shops with live orders', value: shops.filter((shop) => shop.liveOrders > 0).length.toString() },
        ].map((metric) => (
          <article key={metric.label} className="bg-white rounded-2xl border border-gray-100 p-4">
            <p className="text-[11px] font-bold text-gray-400">{metric.label}</p>
            <p className="mt-1 text-xl font-black text-gray-950">{metric.value}</p>
          </article>
        ))}
      </section>

      {ordersQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => <div key={n} className="h-24 rounded-3xl bg-white border border-gray-100 animate-pulse" />)}
        </div>
      ) : ordersQuery.isError ? (
        <div role="alert" className="bg-white rounded-3xl border border-rose-100 p-8 text-center text-sm text-rose-700">
          <p>{ordersQuery.error instanceof Error ? ordersQuery.error.message : 'Shop records could not be loaded.'}</p>
          <button type="button" onClick={() => ordersQuery.refetch()} className="mt-2 font-bold underline">Try again</button>
        </div>
      ) : shops.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 text-gray-500">
          <Store className="w-6 h-6 mx-auto text-gray-300" aria-hidden="true" />
          <p className="font-bold text-sm text-gray-800 mt-3">No shop records yet.</p>
          <p className="text-xs text-gray-400 mt-1">Place your first order and the shop will appear here.</p>
          <Link href="/search" className="inline-flex mt-4 px-5 py-2 rounded-xl bg-[#059669] text-white text-xs font-bold">
            Explore the marketplace
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {shops.map((shop) => (
            <article key={shop.shopId} className="bg-white rounded-3xl border border-gray-100 p-4 flex items-center gap-4 shadow-2xs">
              <Link href={`/shop?id=${encodeURIComponent(shop.shopId)}`} className="relative w-14 h-14 shrink-0 rounded-2xl overflow-hidden bg-[#edf5f0] flex items-center justify-center text-[#059669]">
                <Store className="w-6 h-6" aria-hidden="true" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/shop?id=${encodeURIComponent(shop.shopId)}`} className="text-sm font-extrabold text-gray-950 hover:text-emerald-700">
                  {shop.shopName}
                </Link>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  {shop.ordersCount} order{shop.ordersCount === 1 ? '' : 's'} · {shop.itemsCount} items · last order{' '}
                  {new Date(shop.lastOrderAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
                {shop.liveOrders > 0 && (
                  <span className="inline-block mt-1 text-[10px] font-black rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5">
                    {shop.liveOrders} live order{shop.liveOrders === 1 ? '' : 's'}
                  </span>
                )}
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-black text-gray-950">{formatCurrency(shop.totalSpend)}</p>
                <p className="text-[10px] text-gray-400">lifetime spend</p>
              </div>
              <Link
                href={`/messages?shopId=${encodeURIComponent(shop.shopId)}`}
                className="shrink-0 rounded-xl border border-gray-200 text-gray-500 hover:text-emerald-700 hover:border-emerald-200 p-2 transition"
                aria-label={`Message ${shop.shopName}`}
              >
                <MessageSquare className="w-4 h-4" />
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
