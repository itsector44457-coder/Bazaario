'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import OrderTrackingHeader from './OrderTrackingHeader';
import OrderTrackingMap from './OrderTrackingMap';
import OrderStatusTimeline from './OrderStatusTimeline';
import ShopContactCard from './ShopContactCard';
import TrackingItemCard from './TrackingItemCard';
import { useOrderTracking, useOrders } from '@/lib/hooks/useOrders';

interface OrderTrackingViewProps {
  className?: string;
}

function OrderTrackingContent({ className = '' }: OrderTrackingViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramId = searchParams.get('id') || '';

  const { data: ordersList } = useOrders(1);
  const resolvedId = paramId || ordersList?.orders?.[0]?.id || '';
  const { data: tracking } = useOrderTracking(resolvedId);

  const [activeShopTab, setActiveShopTab] = useState<string>('0');

  const order = tracking?.order ?? ordersList?.orders?.[0];
  const items = order?.items ?? [];
  const selectedItem = items[Number(activeShopTab)] ?? items[0];

  const shopName = selectedItem?.shop_name || 'Sharma Electronics';
  const orderCode = order ? `#${order.id.slice(0, 8).toUpperCase()}` : '#BZ-48213';
  const orderTime = order
    ? new Date(order.created_at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
    : '3:42 PM';

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 space-y-5 ${className}`}>
      <OrderTrackingHeader
        orderId={orderCode}
        orderTime={orderTime}
        shopsCount={items.length || 1}
        activeShopTab={activeShopTab}
        onSelectShopTab={setActiveShopTab}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
        <div className="lg:col-span-7">
          <OrderTrackingMap
            storeName={shopName}
            driverName="Imran Shaikh"
            driverRating={4.9}
            driverVehicle="MH 02 EK 4471 · Delivery Partner"
            etaMinutes={order?.status === 'delivered' ? 0 : 18}
            etaTime={order?.status === 'delivered' ? 'Delivered' : 'Within 20 mins'}
            distanceAway="1.4 km away"
          />
        </div>

        <div className="lg:col-span-5 space-y-4">
          <OrderStatusTimeline otpCode="4 8 2 1" />

          <ShopContactCard
            shopName={shopName}
            phoneNumber={selectedItem?.shop_phone || '+91 98330 21045'}
            onChat={() =>
              router.push(
                selectedItem?.shop_id ? `/messages?shopId=${selectedItem.shop_id}` : '/messages'
              )
            }
          />

          <TrackingItemCard
            itemName={selectedItem?.name || 'Local Store Order'}
            itemVariant={`Qty ${selectedItem?.quantity ?? 1}`}
            itemPrice={selectedItem ? Number(selectedItem.price) : Number(order?.subtotal ?? 0)}
            paidTotal={order ? Number(order.total) : 0}
            itemImage={
              selectedItem?.image_url ||
              'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=300&q=80'
            }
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
