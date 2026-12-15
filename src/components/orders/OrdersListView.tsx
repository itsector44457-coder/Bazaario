'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import OrdersStatsGrid from './OrdersStatsGrid';
import OrdersFilterBar, { OrderFilterTab } from './OrdersFilterBar';
import OrderCardItem, { OrderItemData, OrderStatusType } from './OrderCardItem';
import { useCancelOrder, useOrders } from '@/lib/hooks/useOrders';
import { useMarketplaceCart } from '@/lib/hooks/useCart';
import { useAuthStore } from '@/lib/store/authStore';

interface OrdersListViewProps {
  className?: string;
}

function mapStatus(backendStatus: string): { status: OrderStatusType; label: string } {
  switch (backendStatus) {
    case 'out_for_delivery':
    case 'shipped':
      return { status: 'out-for-delivery', label: backendStatus.replace(/_/g, ' ') };
    case 'placed':
    case 'confirmed':
    case 'packed':
      return { status: 'packing', label: backendStatus.replace(/_/g, ' ') };
    case 'delivered':
      return { status: 'delivered', label: 'Delivered' };
    case 'cancelled':
      return { status: 'cancelled', label: 'Cancelled' };
    default:
      return { status: 'packing', label: backendStatus };
  }
}

export default function OrdersListView({ className = '' }: OrdersListViewProps) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { data, isLoading } = useOrders(1);
  const cancelOrder = useCancelOrder();
  const cart = useMarketplaceCart();

  const [filter, setFilter] = useState<OrderFilterTab>('all');
  const [search, setSearch] = useState('');

  const rawOrders = data?.orders ?? [];

  const allOrders: OrderItemData[] = useMemo(() => {
    return rawOrders.map((ord) => {
      const mapped = mapStatus(ord.status);
      const firstItem = ord.items?.[0];
      const extraCount = (ord.items?.length ?? 1) - 1;
      const title = firstItem
        ? extraCount > 0
          ? `${firstItem.name} + ${extraCount} more`
          : firstItem.name
        : 'Bazaario Marketplace Order';

      return {
        id: ord.id,
        orderNumber: `#${ord.id.slice(0, 8).toUpperCase()}`,
        dateStr: new Date(ord.created_at).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
        status: mapped.status,
        statusLabel: mapped.label.replace(/\b\w/g, (l) => l.toUpperCase()),
        productTitle: title,
        storeName: firstItem?.shop_name || 'Local Bazaario Store',
        variantOrQty: `Qty ${firstItem?.quantity ?? ord.item_count ?? 1}`,
        price: Number(ord.total),
        image:
          firstItem?.image_url ||
          'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=300&q=80',
        bgColor: '#edf5f0',
      };
    });
  }, [rawOrders]);

  const filteredOrders = allOrders.filter((order) => {
    if (filter === 'active') {
      if (order.status !== 'out-for-delivery' && order.status !== 'packing') return false;
    } else if (filter === 'delivered') {
      if (order.status !== 'delivered' && order.status !== 'picked-up') return false;
    } else if (filter === 'cancelled') {
      if (order.status !== 'cancelled') return false;
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.productTitle.toLowerCase().includes(q) ||
        order.storeName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeCount = allOrders.filter(
    (o) => o.status === 'out-for-delivery' || o.status === 'packing'
  ).length;
  const uniqueShopsCount = new Set(allOrders.map((o) => o.storeName)).size;
  const totalSaved = rawOrders.reduce((sum, o) => sum + Number(o.discount || 0), 0);

  if (!isAuthenticated) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center space-y-3">
        <h2 className="text-xl font-extrabold text-gray-900">Sign in to view your orders</h2>
        <p className="text-xs text-gray-500">Your orders, invoices, and real-time tracking are synced to your account.</p>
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
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">My Orders</h1>
      </div>

      <OrdersStatsGrid
        totalOrders={allOrders.length}
        activeOrders={activeCount}
        shopsCount={uniqueShopsCount}
        totalSaved={totalSaved}
      />

      <OrdersFilterBar
        currentFilter={filter}
        onFilterChange={setFilter}
        searchQuery={search}
        onSearchChange={setSearch}
      />

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 rounded-3xl bg-white border border-gray-100 animate-pulse" />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 text-gray-500">
          <p className="font-bold text-sm text-gray-800">No orders found.</p>
          <p className="text-xs text-gray-400 mt-1">Try another filter or explore nearby stores.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((ord) => {
            const raw = rawOrders.find((r) => r.id === ord.id);
            const firstShopId = raw?.items?.[0]?.shop_id;
            return (
              <OrderCardItem
                key={ord.id}
                order={ord}
                onTrackOrder={(id) => router.push(`/order-tracking?id=${encodeURIComponent(id)}`)}
                onChatShop={() =>
                  router.push(firstShopId ? `/messages?shopId=${firstShopId}` : '/messages')
                }
                onReorder={async (id) => {
                  const target = rawOrders.find((r) => r.id === id);
                  for (const item of target?.items ?? []) {
                    if (item.product_id) {
                      await cart.addItem({
                        product_id: item.product_id,
                        quantity: item.quantity,
                        name: item.name,
                        price: Number(item.price),
                        image: item.image_url,
                        shop_name: item.shop_name,
                      });
                    }
                  }
                  router.push('/cart');
                }}
                onReturn={(id) => void cancelOrder.mutateAsync(id)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
