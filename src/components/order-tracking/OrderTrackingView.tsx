'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import OrderTrackingHeader from './OrderTrackingHeader';
import OrderTrackingMap from './OrderTrackingMap';
import OrderStatusTimeline, { type TimelineStep } from './OrderStatusTimeline';
import ShopContactCard from './ShopContactCard';
import TrackingItemCard from './TrackingItemCard';
import { useCancelOrder, useOrderTracking, useOrders } from '@/lib/hooks/useOrders';
import { useAuthStore } from '@/lib/store/authStore';

interface OrderTrackingViewProps {
  className?: string;
}

function OrderTrackingContent({ className = '' }: OrderTrackingViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramId = searchParams.get('id') || '';
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const { data: ordersList, isLoading: ordersLoading } = useOrders(1);
  const resolvedId = paramId || ordersList?.orders?.[0]?.id || '';
  const { data: tracking, isLoading: trackingLoading } = useOrderTracking(resolvedId);
  const cancelOrder = useCancelOrder();

  const [activeShopTab, setActiveShopTab] = useState<string>('0');
  const [feedback, setFeedback] = useState<string | null>(null);

  const order = tracking?.order ?? ordersList?.orders?.[0];
  const items = order?.items ?? [];
  const selectedItem = items[Number(activeShopTab)] ?? items[0];

  if (!isAuthenticated) {
    return (
      <div className={`max-w-xl mx-auto px-4 py-16 text-center ${className}`}>
        <div className="rounded-3xl border border-gray-200 bg-white p-8 space-y-3">
          <h2 className="text-lg font-black text-gray-950">Sign in to track your orders</h2>
          <p className="text-xs text-gray-500">Live order updates are available after signing in.</p>
          <Link
            href="/login?redirect=/order-tracking"
            className="inline-block rounded-xl bg-[#059669] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#047857]"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  if ((ordersLoading || trackingLoading) && !order) {
    return <div className="py-16 text-center text-sm text-gray-500">Loading order tracking...</div>;
  }

  if (!order) {
    return (
      <div className={`max-w-xl mx-auto px-4 py-16 text-center ${className}`}>
        <div className="rounded-3xl border border-gray-200 bg-white p-8 space-y-3">
          <h2 className="text-lg font-black text-gray-950">No orders to track yet</h2>
          <p className="text-xs text-gray-500">Place an order from any local shop to track delivery here.</p>
          <Link
            href="/search"
            className="inline-block rounded-xl bg-[#059669] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#047857]"
          >
            Browse products
          </Link>
        </div>
      </div>
    );
  }

  const shopName = selectedItem?.shop_name || 'Local Shop';
  const orderCode = `#${order.id.slice(0, 8).toUpperCase()}`;
  const orderTime = new Date(order.created_at).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

  const timelineSteps: TimelineStep[] = (tracking?.timeline ?? []).map((step) => ({
    title: step.label,
    status: step.current ? 'current' : step.completed ? 'completed' : 'pending',
  }));

  const shopTabs = items.map((item, idx) => ({
    id: String(idx),
    name: item.shop_name || item.name,
  }));

  const canCancel = order.status === 'placed' || order.status === 'confirmed';

  const handleCancel = async () => {
    setFeedback(null);
    try {
      await cancelOrder.mutateAsync(order.id);
      setFeedback('Order cancelled successfully.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Could not cancel order.');
    }
  };

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 space-y-5 ${className}`}>
      <OrderTrackingHeader
        orderId={orderCode}
        orderTime={orderTime}
        shopsCount={items.length}
        shops={shopTabs}
        activeShopTab={activeShopTab}
        onSelectShopTab={setActiveShopTab}
      />

      {feedback && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
        <div className="lg:col-span-7">
          <OrderTrackingMap
            storeName={shopName}
            statusLabel={order.status.replace(/_/g, ' ')}
            etaTime={order.status === 'delivered' ? 'Delivered' : undefined}
          />
        </div>

        <div className="lg:col-span-5 space-y-4">
          <OrderStatusTimeline steps={timelineSteps} />

          <ShopContactCard
            shopName={shopName}
            phoneNumber={selectedItem?.shop_phone || ''}
            onChat={() =>
              router.push(
                selectedItem?.shop_id ? `/messages?shopId=${selectedItem.shop_id}` : '/messages'
              )
            }
          />

          <TrackingItemCard
            itemName={selectedItem?.name || 'Order Item'}
            itemVariant={`Qty ${selectedItem?.quantity ?? 1}`}
            itemPrice={selectedItem ? Number(selectedItem.price) : Number(order.subtotal)}
            paidTotal={Number(order.total)}
            itemImage={selectedItem?.image_url || undefined}
            canCancel={canCancel}
            isCancelling={cancelOrder.isPending}
            onHelp={() => router.push('/messages')}
            onCancelItem={handleCancel}
          />
        </div>
      </div>
    </div>
  );
}

export default function OrderTrackingView({ className = '' }: OrderTrackingViewProps) {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-gray-500">Loading tracking...</div>}>
      <OrderTrackingContent className={className} />
    </Suspense>
  );
}
