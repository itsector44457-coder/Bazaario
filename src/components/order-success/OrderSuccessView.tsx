'use client';

import React, { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import OrderSuccessConfirmationCard from './OrderSuccessConfirmationCard';
import OrderSplitShopsCard, { SplitShopOrder } from './OrderSplitShopsCard';
import OrderSuccessActions from './OrderSuccessActions';
import { useOrder, useOrders } from '@/lib/hooks/useOrders';
import { useAuthStore } from '@/lib/store/authStore';

interface OrderSuccessViewProps {
  className?: string;
}

function OrderSuccessContent({ className = '' }: OrderSuccessViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryOrderId = searchParams.get('id') || '';
  const user = useAuthStore((s) => s.user);

  const { data: specificOrder } = useOrder(queryOrderId);
  const { data: recentOrders } = useOrders(1);
  const order = specificOrder ?? recentOrders?.orders?.[0];

  const splitOrders: SplitShopOrder[] | undefined = order?.items?.map((item, idx) => ({
    id: item.shop_id || `shop-${idx}`,
    subOrderId: `#${order.id.slice(0, 6).toUpperCase()}-${String.fromCharCode(65 + idx)}`,
    shopName: item.shop_name || 'Local Bazaario Store',
    itemTitle: `${item.name} × ${item.quantity}`,
    eta: 'Arriving within 35-45 mins',
    status: order.status === 'confirmed' ? 'Accepted' : 'Packing',
    image:
      item.image_url ||
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=300&q=80',
    bgColor: '#edf5f0',
  }));

  const addr = order?.address_snapshot as Record<string, string> | undefined;
  const formattedAddress = addr
    ? `${addr.address_line || ''}, ${addr.city || 'Mumbai'} ${addr.pincode || ''}`
    : undefined;

  return (
    <div className={`max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-5 pb-24 md:pb-10 ${className}`}>
      <OrderSuccessConfirmationCard
        orderId={order ? `#${order.id.slice(0, 8).toUpperCase()}` : '#BZ-ORDER'}
        customerName={user?.name?.split(' ')[0] || 'Customer'}
        amountPaid={order ? Number(order.total) : 0}
        paymentMethod={order?.payment_method?.toUpperCase() || 'UPI'}
        placedOn={
          order
            ? new Date(order.created_at).toLocaleString('en-IN', {
                day: 'numeric',
                month: 'short',
                hour: 'numeric',
                minute: '2-digit',
              })
            : 'Just now'
        }
      />

      <OrderSplitShopsCard
        orders={splitOrders}
        deliveryAddressTitle={addr?.label ? `Delivering to ${addr.label}` : 'Delivering to Home'}
        deliveryAddressText={formattedAddress}
        onChatWithShop={(shopName) => {
          const item = order?.items?.find((i) => i.shop_name === shopName);
          router.push(item?.shop_id ? `/messages?shopId=${item.shop_id}` : '/messages');
        }}
      />

      <OrderSuccessActions
        onTrackOrder={() =>
          router.push(order ? `/order-tracking?id=${encodeURIComponent(order.id)}` : '/order-tracking')
        }
        onViewOrders={() => router.push('/orders')}
        onContinueShopping={() => router.push('/')}
      />
    </div>
  );
}

export default function OrderSuccessView({ className = '' }: OrderSuccessViewProps) {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-gray-500">Loading order details...</div>}>
      <OrderSuccessContent className={className} />
    </Suspense>
  );
}
