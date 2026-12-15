'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ShoppingBag,
  ShieldCheck,
  Truck,
  Store,
  Sparkles,
  ArrowRight,
  PackageCheck,
  ShoppingCart,
  Heart,
  CheckCircle2,
} from 'lucide-react';
import ShopCartGroupCard, { ShopGroupData } from './ShopCartGroupCard';
import CouponApplyCard from './CouponApplyCard';
import OrderSummaryCard from './OrderSummaryCard';
import { useMarketplaceCart } from '@/lib/hooks/useCart';
import * as cartApi from '@/lib/api/cart';
import { useAuthStore } from '@/lib/store/authStore';

interface CartViewProps {
  onProceedToCheckout?: () => void;
  className?: string;
}

function CartToast({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="fixed bottom-24 md:bottom-8 right-4 z-[100] flex items-center gap-3 bg-[#102D23] text-white px-5 py-3.5 rounded-2xl shadow-2xl shadow-emerald-950/20 border border-white/10 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
      <span className="text-sm font-semibold">{message}</span>
    </div>
  );
}

function CartStat({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 bg-white border border-gray-100 rounded-2xl px-4 py-3 shadow-sm">
      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-[11px] text-gray-400 font-medium">{label}</p>
        <p className="text-sm font-extrabold text-gray-900">{value}</p>
      </div>
    </div>
  );
}

const SHOP_COLORS = ['#064e3b', '#db2777', '#f59e0b', '#0284c7', '#7c3aed'];

export default function CartView({ onProceedToCheckout, className = '' }: CartViewProps) {
  const cart = useMarketplaceCart();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [fulfilmentMap, setFulfilmentMap] = useState<Record<string, 'delivery' | 'pickup'>>({});
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [savedForLater, setSavedForLater] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(''), 2500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = sessionStorage.getItem('bazaario_coupon');
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as { code: string; discount: number };
        if (parsed.code) {
          setCouponCode(parsed.code);
          setCouponDiscount(parsed.discount);
          setCouponApplied(true);
        }
      } catch {
        // ignore
      }
    }
  }, []);

  const groups: ShopGroupData[] = useMemo(() => {
    return cart.items.map((ci, idx) => {
      const shopName = ci.shop_name || 'Bazaario Store';
      const initials = shopName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      return {
        shopId: ci.product_id,
        shopName,
        avatarText: initials || 'BZ',
        avatarBg: SHOP_COLORS[idx % SHOP_COLORS.length],
        isVerified: true,
        deliveryTime: ci.delivery_eta || '35 min',
        deliveryFee: 0,
        fulfilmentType: fulfilmentMap[ci.product_id] ?? 'delivery',
        item: {
          id: ci.product_id,
          name: ci.name,
          variant: 'Standard',
          price: Number(ci.price),
          originalPrice: ci.original_price ? Number(ci.original_price) : undefined,
          quantity: ci.quantity,
          image:
            ci.image ||
            'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
          bgColor: '#edf5f0',
        },
      };
    });
  }, [cart.items, fulfilmentMap]);

  const totalItemsCount = cart.totalCount;
  const subtotal = cart.subtotal;
  const uniqueShopCount = new Set(cart.items.map((i) => i.shop_name || i.shop_id || i.product_id)).size;
  const deliveryFee = subtotal >= 499 || subtotal === 0 ? 0 : 39;
  const platformFee = 0;
  const discount = couponApplied ? Math.min(couponDiscount, subtotal) : 0;
  const total = Math.max(0, subtotal + deliveryFee + platformFee - discount);
  const originalTotal = cart.items.reduce(
    (acc, item) => acc + Number(item.original_price || item.price) * item.quantity,
    0
  );
  const totalSavings = Math.max(0, originalTotal - subtotal + discount);

  const handleApplyCoupon = async (code: string) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      setToastMessage('Please enter a coupon code');
      return;
    }

    try {
      let discountAmount = 0;
      if (isAuthenticated) {
        const res = await cartApi.validateCoupon(normalized, subtotal);
        discountAmount = res.discount_amount;
      } else {
        if (normalized === 'BAZAARIO10') discountAmount = Math.min(300, Math.round(subtotal * 0.1));
        else if (normalized === 'WELCOME100' && subtotal >= 999) discountAmount = 100;
        else if (normalized === 'LOCAL50' && subtotal >= 299) discountAmount = 50;
        else throw new Error('Try BAZAARIO10, WELCOME100, or LOCAL50');
      }

      setCouponCode(normalized);
      setCouponDiscount(discountAmount);
      setCouponApplied(true);
      sessionStorage.setItem('bazaario_coupon', JSON.stringify({ code: normalized, discount: discountAmount }));
      setToastMessage(`Coupon ${normalized} applied! Saved ₹${discountAmount}`);
    } catch (err) {
      setCouponApplied(false);
      setCouponDiscount(0);
      setToastMessage(err instanceof Error ? err.message : 'Invalid coupon code');
    }
  };

  const handleRemoveCoupon = () => {
    setCouponApplied(false);
    setCouponDiscount(0);
    setCouponCode('');
    sessionStorage.removeItem('bazaario_coupon');
    setToastMessage('Coupon removed');
  };

  if (cart.isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-gray-500">
        Loading your cart...
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className={`min-h-[75vh] bg-[#F7FAF8] ${className}`}>
        <CartToast message={toastMessage} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700 hover:text-emerald-900 transition">
            <ArrowLeft className="w-4 h-4" /> Continue Shopping
          </Link>
          <div className="max-w-xl mx-auto mt-12 sm:mt-20 text-center bg-white border border-gray-100 rounded-[2rem] p-8 sm:p-14 shadow-sm">
            <div className="w-24 h-24 mx-auto mb-7 rounded-[2rem] bg-emerald-50 flex items-center justify-center text-emerald-700">
              <ShoppingBag className="w-11 h-11 stroke-[1.5]" />
            </div>
            <span className="text-[11px] uppercase tracking-[0.2em] font-extrabold text-emerald-700">
              Your shopping journey
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-950 mt-3">
              Your cart is empty!
            </h2>
            <p className="text-sm text-gray-500 leading-6 mt-4 max-w-sm mx-auto">
              Discover products from shops around your neighborhood and add your favorites.
            </p>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-3 mt-8 px-8 py-4 rounded-2xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-extrabold shadow-lg shadow-emerald-200 transition-all duration-300"
            >
              Explore Stores <ArrowRight className="w-4 h-4" />
            </Link>
            {savedForLater.length > 0 && (
              <div className="mt-8 pt-6 border-t border-gray-100 text-left">
                <p className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-3">
                  <Heart className="w-4 h-4 text-pink-500" />
                  Saved for later ({savedForLater.length})
                </p>
                {savedForLater.map((name, index) => (
                  <p key={`${name}-${index}`} className="text-sm text-gray-500 py-1">{name}</p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-[#F7FAF8] pb-28 lg:pb-12 ${className}`}>
      <CartToast message={toastMessage} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 pt-7 sm:pt-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 mb-8">
          <div>
            <Link href="/" className="inline-flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-emerald-700 transition mb-4">
              <ArrowLeft className="w-4 h-4" /> Continue Shopping
            </Link>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-950">My Cart</h1>
                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                  Your neighborhood shopping, synced live with your account.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 px-4 py-3 bg-white border border-gray-100 rounded-2xl shadow-sm">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-700">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Cart Items</p>
              <p className="text-sm font-extrabold text-gray-900">{totalItemsCount} Products</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
          <CartStat icon={PackageCheck} label="Items in your cart" value={`${totalItemsCount} Items`} />
          <CartStat icon={Store} label="Shopping from" value={`${uniqueShopCount} Local Shops`} />
          <CartStat icon={Truck} label="Your total savings" value={`₹${totalSavings.toLocaleString('en-IN')}`} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-8 space-y-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-extrabold text-gray-900">
                Your Items <span className="text-gray-400 font-semibold ml-2 text-sm">({groups.length})</span>
              </h2>
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5" /> Trusted Stores
              </span>
            </div>

            {groups.map((group) => (
              <div key={group.shopId} className="animate-in fade-in slide-in-from-bottom-3 duration-500">
                <ShopCartGroupCard
                  data={group}
                  onUpdateQuantity={(newQty) => void cart.updateQuantity(group.shopId, newQty)}
                  onRemoveItem={() => {
                    void cart.removeItem(group.shopId);
                    setToastMessage(`"${group.item.name}" removed from cart`);
                  }}
                  onSaveForLater={() => {
                    setSavedForLater((prev) => [...prev, group.item.name]);
                    void cart.removeItem(group.shopId);
                    setToastMessage(`${group.item.name} saved for later`);
                  }}
                  onToggleFulfilment={(type) => {
                    setFulfilmentMap((prev) => ({ ...prev, [group.shopId]: type }));
                    setToastMessage(type === 'delivery' ? 'Delivery selected' : 'Store pickup selected');
                  }}
                />
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-6">
            <CouponApplyCard
              initialCode={couponCode || 'BAZAARIO10'}
              isApplied={couponApplied}
              onApplyCoupon={(code) => void handleApplyCoupon(code)}
              onRemoveCoupon={handleRemoveCoupon}
            />

            <OrderSummaryCard
              totalItemsCount={totalItemsCount}
              subtotal={subtotal}
              deliveryFee={deliveryFee}
              shopsCount={uniqueShopCount}
              couponCode={couponCode}
              couponDiscount={discount}
              platformFee={platformFee}
              total={total}
              totalSavings={totalSavings}
              onProceedToCheckout={onProceedToCheckout}
            />

            <div className="flex items-center justify-center gap-2 text-[11px] text-gray-400 py-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Try coupon <span className="font-mono font-bold text-emerald-700">BAZAARIO10</span> or{' '}
              <span className="font-mono font-bold text-emerald-700">LOCAL50</span>
            </div>
          </div>
        </div>

        <div className="mt-12 mb-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-gray-200 pt-6">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <p className="text-xs font-semibold text-gray-500">Discover the convenience of shopping local.</p>
          </div>
          <p className="text-[11px] text-gray-400">Made for your neighborhood · Bazaario</p>
        </div>
      </div>

      {/* Mobile Sticky Checkout */}
      <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white/95 backdrop-blur-xl border-t border-gray-100 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Total Payable</p>
            <p className="text-xl font-black text-gray-950">₹{total.toLocaleString('en-IN')}</p>
          </div>
          <Link
            href="/checkout"
            onClick={() => onProceedToCheckout?.()}
            className="flex-1 max-w-[230px] flex items-center justify-center gap-2 bg-[#059669] hover:bg-[#047857] text-white text-sm font-extrabold py-3.5 px-4 rounded-2xl shadow-lg shadow-emerald-200"
          >
            Checkout <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
