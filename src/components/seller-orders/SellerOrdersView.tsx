'use client';
import { useSellerOrders, useUpdateSellerOrderStatus } from '@/lib/hooks/useSeller';
import { useAuthStore } from '@/lib/store/authStore';
import type { Order } from '@/lib/api/types';

function mapOrderStatusToTab(status: Order['status']): 'new' | 'preparing' | 'ready' | 'out_for_delivery' | 'completed' | 'cancelled' {
  switch (status) {
    case 'confirmed':
      return 'preparing';
    case 'packed':
    case 'shipped':
      return 'ready';
    case 'out_for_delivery':
      return 'out_for_delivery';
    case 'delivered':
      return 'completed';
    case 'cancelled':
      return 'cancelled';
    default:
      return 'new';
  }
}

function getNextBackendStatus(current: string): string {
  switch (current) {
    case 'placed':
      return 'confirmed';
    case 'confirmed':
      return 'packed';
    case 'packed':
    case 'shipped':
      return 'out_for_delivery';
    case 'out_for_delivery':
      return 'delivered';
    default:
      return 'confirmed';
  }
}

import React, { useState } from 'react';
import {
  Download,
  Search,
  ChevronDown,
  Filter,
} from 'lucide-react';
import SellerOrdersList, { SellerOrderSummary } from './SellerOrdersList';
import SellerOrderDetail from './SellerOrderDetail';

const INITIAL_ORDERS: SellerOrderSummary[] = [
  {
    id: 'ord-48219-a',
    orderNumber: '#BZ-48219-A',
    customerName: 'Ananya Iyer',
    customerPhone: '+91 98201 44518',
    customerOrdersCount: 6,
    customerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    timeAgo: '2 min',
    fulfilmentType: 'delivery',
    paymentMethod: 'UPI',
    itemCount: 1,
    totalAmount: 2499,
    status: 'new',
    deliveryAddress: 'Flat 304, Sea Breeze CHS, Four Bungalows, Andheri West, Mumbai 400053',
    distanceKm: '2.3 KM',
    customerNote: "Please gift wrap, it's a birthday present 🎁",
    items: [
      {
        name: 'Wireless ANC Headphones',
        sku: 'SKU SE-HP-0142',
        variant: 'Midnight Black · Qty 1',
        quantity: 1,
        price: 2499,
        image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=300&q=80',
      },
    ],
    earnings: {
      itemTotal: 2499.0,
      deliveryFee: 30.0,
      commissionAmount: 199.92,
      commissionGst: 35.99,
      netReceived: 2293.09,
    },
    payoutDateText: "Settles in Monday's payout (3 Nov)",
    acceptRemainingSeconds: 192,
  },
  {
    id: 'ord-48217-b',
    orderNumber: '#BZ-48217-B',
    customerName: 'Vikram Singh',
    customerPhone: '+91 98204 77123',
    customerOrdersCount: 2,
    customerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    timeAgo: '9 min',
    fulfilmentType: 'pickup',
    paymentMethod: 'Card',
    itemCount: 1,
    totalAmount: 3499,
    status: 'new',
    deliveryAddress: 'Store pickup · Customer collects from Sharma Electronics counter',
    distanceKm: '0.0 KM',
    items: [
      {
        name: 'Fit Pro Smartwatch',
        sku: 'SKU SE-SW-0088',
        variant: 'Space Gray · Qty 1',
        quantity: 1,
        price: 3499,
        image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=300&q=80',
      },
    ],
    earnings: {
      itemTotal: 3499.0,
      deliveryFee: 0.0,
      commissionAmount: 279.92,
      commissionGst: 50.39,
      netReceived: 3168.69,
    },
    payoutDateText: "Settles in Monday's payout (3 Nov)",
    acceptRemainingSeconds: 540,
  },
  {
    id: 'ord-48214',
    orderNumber: '#BZ-48214',
    customerName: 'Meera Joshi',
    customerPhone: '+91 98205 99341',
    customerOrdersCount: 4,
    customerAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
    timeAgo: '14 min',
    fulfilmentType: 'delivery',
    paymentMethod: 'COD',
    itemCount: 2,
    totalAmount: 3198,
    status: 'new',
    deliveryAddress: 'Shop 8, Lokhandwala Complex, Andheri West, Mumbai 400053',
    distanceKm: '1.5 KM',
    items: [
      {
        name: 'Studio Bass Over-ear Headphones',
        sku: 'SKU SE-HP-0097',
        variant: 'Black · Qty 1',
        quantity: 1,
        price: 1899,
        image: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'Pulse Smart Band',
        sku: 'SKU SE-SW-0094',
        variant: 'Navy Blue · Qty 1',
        quantity: 1,
        price: 1299,
        image: 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=300&q=80',
      },
    ],
    earnings: {
      itemTotal: 3198.0,
      deliveryFee: 30.0,
      commissionAmount: 255.84,
      commissionGst: 46.05,
      netReceived: 2926.11,
    },
    payoutDateText: "Settles in Monday's payout (3 Nov)",
    acceptRemainingSeconds: 840,
  },
  {
    id: 'ord-48211',
    orderNumber: '#BZ-48211',
    customerName: 'Farhan Qureshi',
    customerPhone: '+91 98209 11024',
    customerOrdersCount: 1,
    customerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
    timeAgo: '18 min',
    fulfilmentType: 'delivery',
    paymentMethod: 'UPI',
    itemCount: 3,
    totalAmount: 1847,
    status: 'new',
    deliveryAddress: 'Bldg 12, Shastri Nagar, Andheri West, Mumbai 400053',
    distanceKm: '3.1 KM',
    items: [
      {
        name: 'USB-C 65W Fast Charger',
        sku: 'SKU SE-CH-0210',
        variant: 'White · Qty 1',
        quantity: 1,
        price: 1199,
        image: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=300&q=80',
      },
      {
        name: 'Braided Type-C Cable 2m',
        sku: 'SKU SE-CB-0044',
        variant: 'Red · Qty 2',
        quantity: 2,
        price: 648,
        image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=300&q=80',
      },
    ],
    earnings: {
      itemTotal: 1847.0,
      deliveryFee: 30.0,
      commissionAmount: 147.76,
      commissionGst: 26.6,
      netReceived: 1702.64,
    },
    payoutDateText: "Settles in Monday's payout (3 Nov)",
    acceptRemainingSeconds: 1080,
  },
];

type OrderStatusTab = 'new' | 'preparing' | 'ready' | 'out_for_delivery' | 'completed' | 'cancelled';

interface SellerOrdersViewProps {
  className?: string;
}

export default function SellerOrdersView({ className = '' }: SellerOrdersViewProps) {
  const [orders, setOrders] = useState<SellerOrderSummary[]>(INITIAL_ORDERS);
  const [selectedOrderId, setSelectedOrderId] = useState<string>('ord-48219-a');
  const [activeTab, setActiveTab] = useState<OrderStatusTab>('new');
  const [searchQuery, setSearchQuery] = useState('');
  const [timeFilter, setTimeFilter] = useState('Today');
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list');
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { data: sellerOrdersData } = useSellerOrders();
  const updateStatusMutation = useUpdateSellerOrderStatus();

  const rawStatusMap = React.useMemo(() => {
    const map: Record<string, string> = {};
    for (const o of sellerOrdersData?.orders ?? []) {
      map[o.id] = o.status;
    }
    return map;
  }, [sellerOrdersData]);

  React.useEffect(() => {
    if (!isAuthenticated || !sellerOrdersData?.orders) return;
    const mapped: SellerOrderSummary[] = sellerOrdersData.orders.map((o: Order) => {
      const subtotal = Number(o.subtotal ?? o.total ?? 0);
      const deliveryFee = Number(o.delivery_charge ?? 0);
      const commAmt = Math.round(subtotal * 0.08 * 100) / 100;
      const commGst = Math.round(commAmt * 0.18 * 100) / 100;
      const net = Math.max(0, Math.round((subtotal - commAmt - commGst) * 100) / 100);
      const addr = o.address_snapshot as Record<string, unknown> | undefined;
      const formattedAddress = addr
        ? [addr.address_line, addr.area, addr.city, addr.pincode].filter(Boolean).join(', ')
        : 'Local pickup / address on file';
      const payMethodRaw = (o.payment_method || 'UPI').toUpperCase();
      const paymentMethod: 'UPI' | 'Card' | 'COD' =
        payMethodRaw === 'COD' ? 'COD' : payMethodRaw === 'CARD' ? 'Card' : 'UPI';

      return {
        id: o.id,
        orderNumber: `#BZ-${o.id.slice(0, 6).toUpperCase()}`,
        customerName: o.shopper_name || 'Bazaario Customer',
        customerPhone: o.shopper_phone || '+91 98200 00000',
        customerOrdersCount: 1,
        customerAvatar:
          'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
        timeAgo: new Date(o.created_at).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
        }),
        fulfilmentType: addr ? 'delivery' : 'pickup',
        paymentMethod,
        itemCount: (o.items ?? []).reduce((sum, it) => sum + Number(it.quantity ?? 1), 0) || 1,
        totalAmount: Number(o.total ?? subtotal),
        status: mapOrderStatusToTab(o.status),
        deliveryAddress: formattedAddress,
        distanceKm: '1.2 KM',
        items: (o.items ?? []).map((it) => ({
          name: it.name,
          sku: `SKU ${String(it.product_id || it.id).slice(0, 8).toUpperCase()}`,
          variant: `Qty ${it.quantity}`,
          quantity: Number(it.quantity ?? 1),
          price: Number(it.price ?? 0),
          image:
            it.image_url ||
            'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=300&q=80',
        })),
        earnings: {
          itemTotal: subtotal,
          deliveryFee,
          commissionAmount: commAmt,
          commissionGst: commGst,
          netReceived: net,
        },
        payoutDateText:
          o.payment_status === 'paid' ? 'Included in weekly payout' : 'Settles upon delivery',
        acceptRemainingSeconds: o.status === 'placed' ? 720 : 0,
      };
    });
    setOrders(mapped);
    if (mapped.length > 0 && !mapped.some((m) => m.id === selectedOrderId)) {
      setSelectedOrderId(mapped[0].id);
    }
  }, [isAuthenticated, sellerOrdersData]);

  const filterTabs: { key: OrderStatusTab; label: string; count?: number }[] = isAuthenticated
    ? [
        { key: 'new', label: 'New', count: orders.filter((o) => o.status === 'new').length },
        { key: 'preparing', label: 'Preparing', count: orders.filter((o) => o.status === 'preparing').length },
        { key: 'ready', label: 'Ready', count: orders.filter((o) => o.status === 'ready').length },
        { key: 'out_for_delivery', label: 'Out for delivery', count: orders.filter((o) => o.status === 'out_for_delivery').length },
        { key: 'completed', label: 'Completed', count: orders.filter((o) => o.status === 'completed').length },
        { key: 'cancelled', label: 'Cancelled', count: orders.filter((o) => o.status === 'cancelled').length },
      ]
    : [
        { key: 'new', label: 'New', count: 4 },
        { key: 'preparing', label: 'Preparing', count: 3 },
        { key: 'ready', label: 'Ready', count: 2 },
        { key: 'out_for_delivery', label: 'Out for delivery', count: 1 },
        { key: 'completed', label: 'Completed', count: 16 },
        { key: 'cancelled', label: 'Cancelled' },
      ];

  const handleSelectOrder = (id: string) => {
    setSelectedOrderId(id);
    setMobileView('detail');
  };

  const handleAcceptOrder = async (id: string) => {
    const nextBackend = getNextBackendStatus(rawStatusMap[id] ?? 'placed');
    setOrders((prev) =>
      prev.map((o) =>
        o.id === id ? { ...o, status: mapOrderStatusToTab(nextBackend as Order['status']) } : o
      )
    );
    if (isAuthenticated && /^[0-9a-f-]{36}$/i.test(id)) {
      try {
        await updateStatusMutation.mutateAsync({ orderId: id, status: nextBackend });
        setStatusFeedback(`Order updated to ${nextBackend.replace(/_/g, ' ')}.`);
      } catch (err) {
        setStatusFeedback(err instanceof Error ? err.message : 'Failed to update order status');
      }
      return;
    }
    setStatusFeedback('Order accepted! Sent to preparing queue.');
  };

  const handleRejectOrder = async (id: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, status: 'cancelled' } : o))
    );
    if (isAuthenticated && /^[0-9a-f-]{36}$/i.test(id)) {
      try {
        await updateStatusMutation.mutateAsync({ orderId: id, status: 'cancelled' });
        setStatusFeedback('Order cancelled.');
      } catch (err) {
        setStatusFeedback(err instanceof Error ? err.message : 'Failed to cancel order');
      }
      return;
    }
    setStatusFeedback('Order rejected.');
  };

  // Filtered orders
  const filteredOrders = orders.filter((o) => {
    if (o.status !== activeTab) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNumber = o.orderNumber.toLowerCase().includes(q);
      const matchCustomer = o.customerName.toLowerCase().includes(q);
      return matchNumber || matchCustomer;
    }

    return true;
  });

  const selectedOrder = filteredOrders.find((o) => o.id === selectedOrderId) || filteredOrders[0] || orders[0];

  return (
    <div className={`space-y-6 select-none ${className}`}>
      {statusFeedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center justify-between">
          <span>{statusFeedback}</span>
          <button
            type="button"
            onClick={() => setStatusFeedback(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold"
          >
            Dismiss
          </button>
        </div>
      )}
      {/* 1. Page Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
            Orders
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {isAuthenticated
              ? `${orders.length} orders · ₹${orders.reduce((s, o) => s + o.totalAmount, 0).toLocaleString('en-IN')} total`
              : '26 orders today · ₹48,920 sales'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Date Selector */}
          <div className="relative">
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value)}
              className="appearance-none bg-white border border-gray-200 rounded-xl px-4 py-2 pr-8 text-xs font-bold text-gray-700 outline-none focus:border-[#059669] cursor-pointer shadow-2xs"
            >
              <option value="Today">Today</option>
              <option value="Yesterday">Yesterday</option>
              <option value="This week">This week</option>
              <option value="This month">This month</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Export Button */}
          <button
            type="button"
            onClick={() => alert('Exporting orders CSV for ' + timeFilter)}
            className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 transition shadow-2xs flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-gray-600" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* 2. Status Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {filterTabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setMobileView('list');
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                isActive
                  ? 'bg-[#064e3b] text-white shadow-xs'
                  : 'bg-white hover:bg-gray-100 text-gray-600 border border-gray-100'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`w-4 h-4 rounded-full text-[10px] font-black flex items-center justify-center ${
                    isActive ? 'bg-[#f59e0b] text-[#78350f]' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 3. Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 stroke-[2.2]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by order ID or customer"
          className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 placeholder-gray-400 outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/20 transition shadow-2xs"
        />
      </div>

      {/* 4. Master-Detail 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Column: Orders List (5 cols on desktop, toggled on mobile) */}
        <div
          className={`lg:col-span-5 ${
            mobileView === 'detail' ? 'hidden lg:block' : 'block'
          }`}
        >
          <SellerOrdersList
            orders={filteredOrders}
            selectedOrderId={selectedOrderId}
            onSelectOrder={handleSelectOrder}
          />
        </div>

        {/* Right Column: Order Detail View (7 cols on desktop, toggled on mobile) */}
        <div
          className={`lg:col-span-7 sticky top-6 ${
            mobileView === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          {selectedOrder ? (
            <SellerOrderDetail
              order={selectedOrder}
              onAcceptOrder={handleAcceptOrder}
              onRejectOrder={handleRejectOrder}
              onBackMobile={() => setMobileView('list')}
            />
          ) : (
            <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center text-gray-400">
              <p className="text-sm font-bold text-gray-700">Select an order</p>
              <p className="text-xs text-gray-400 mt-1">Click an order on the left to view details.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

