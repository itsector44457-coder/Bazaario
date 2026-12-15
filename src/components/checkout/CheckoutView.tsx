'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, LogIn } from 'lucide-react';
import DeliveryAddressSection from './DeliveryAddressSection';
import PaymentMethodSection, { PaymentMethod } from './PaymentMethodSection';
import CheckoutOrderSummary, { CheckoutItem } from './CheckoutOrderSummary';
import { useMarketplaceCart } from '@/lib/hooks/useCart';
import { useAddresses } from '@/lib/hooks/useUsers';
import { usePlaceOrder } from '@/lib/hooks/useOrders';
import { confirmDemoPayment, createRazorpayOrder } from '@/lib/api/orders';
import { useAuthStore } from '@/lib/store/authStore';

export default function CheckoutView() {
  const router = useRouter();
  const cart = useMarketplaceCart();
  const { user, isAuthenticated } = useAuthStore();
  const { data: addresses } = useAddresses();
  const placeOrderMutation = usePlaceOrder();

  const [selectedAddressId, setSelectedAddressId] = useState('home');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('upi');
  const [couponState, setCouponState] = useState<{ code: string; discount: number }>({
    code: '',
    discount: 0,
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);

  useEffect(() => {
    if (addresses && addresses.length > 0 && selectedAddressId === 'home') {
      const def = addresses.find((a) => a.is_default) ?? addresses[0];
      setSelectedAddressId(def.id);
    }
  }, [addresses, selectedAddressId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = sessionStorage.getItem('bazaario_coupon');
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as { code: string; discount: number };
        setCouponState(parsed);
      } catch {
        // ignore
      }
    }
  }, []);

  const checkoutItems: CheckoutItem[] = cart.items.map((item) => ({
    id: item.product_id,
    name: item.name,
    store: item.shop_name || 'Local Store',
    quantity: item.quantity,
    price: Number(item.price),
    image:
      item.image ||
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=300&q=80',
    bgColor: '#edf5f0',
  }));

  const subtotal = cart.subtotal;
  const delivery = subtotal >= 499 || subtotal === 0 ? 0 : 39;
  const coupon = Math.min(couponState.discount || 0, subtotal);
  const platformFee = 0;
  const total = Math.max(0, subtotal + delivery + platformFee - coupon);

  const handlePay = async () => {
    setErrorMsg(null);
    if (!isAuthenticated) {
      router.push('/login?role=shopper');
      return;
    }
    if (cart.items.length === 0) {
      setErrorMsg('Your cart is empty. Add items before checking out.');
      return;
    }

    setIsPaying(true);
    try {
      const chosenAddr = addresses?.find((a) => a.id === selectedAddressId) ?? addresses?.[0];
      const addressSnapshot = chosenAddr
        ? {
            label: chosenAddr.label,
            name: user?.name || 'Customer',
            phone: user?.phone || '',
            address_line: chosenAddr.address_line,
            city: chosenAddr.city,
            pincode: chosenAddr.pincode,
            instructions: deliveryInstructions,
          }
        : {
            label: 'Home',
            name: user?.name || 'Rahul Sharma',
            phone: user?.phone || '9820144518',
            address_line: 'Flat 402, Sea Breeze Apartments, Lokhandwala Complex, Andheri West',
            city: 'Mumbai',
            pincode: '400053',
            instructions: deliveryInstructions,
          };

      const order = await placeOrderMutation.mutateAsync({
        payment_method: selectedMethod,
        address_snapshot: addressSnapshot,
        coupon_code: couponState.code || undefined,
      });

      if (selectedMethod !== 'cod') {
        await createRazorpayOrder(order.id);
        await confirmDemoPayment(order.id);
      }

      sessionStorage.removeItem('bazaario_coupon');
      router.push(`/order-success?id=${encodeURIComponent(order.id)}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-8">
      {!isAuthenticated && (
        <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <LogIn className="w-4 h-4 shrink-0" />
            <span>Sign in to sync your cart and complete checkout with live order tracking.</span>
          </div>
          <Link
            href="/login"
            className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#059669] text-white font-bold hover:bg-[#047857]"
          >
            Sign In Now
          </Link>
        </div>
      )}

      {errorMsg && (
        <div className="mb-5 flex items-center gap-2 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-8 space-y-5">
          <DeliveryAddressSection
            addresses={addresses}
            selectedAddressId={selectedAddressId}
            onSelectAddress={setSelectedAddressId}
            deliveryInstructions={deliveryInstructions}
            onInstructionsChange={setDeliveryInstructions}
          />
          <PaymentMethodSection selectedMethod={selectedMethod} onSelectMethod={setSelectedMethod} />
        </div>

        <div className="lg:col-span-4">
          <CheckoutOrderSummary
            items={checkoutItems}
            subtotal={subtotal}
            delivery={delivery}
            coupon={coupon}
            platformFee={platformFee}
            total={total}
            onPay={isPaying ? undefined : handlePay}
            onEditCart={() => router.push('/cart')}
          />
        </div>
      </div>

      <div className="fixed bottom-16 left-0 right-0 z-40 bg-white border-t border-gray-100 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] px-4 py-3 flex items-center justify-between gap-3 lg:hidden">
        <div>
          <p className="text-[11px] text-gray-500 font-medium">To pay</p>
          <p className="text-base font-extrabold text-gray-950">₹{total.toLocaleString('en-IN')}</p>
        </div>
        <button
          type="button"
          disabled={isPaying}
          onClick={handlePay}
          className="flex-1 max-w-xs bg-[#059669] hover:bg-[#047857] text-white text-sm font-extrabold py-3 px-6 rounded-2xl shadow-lg shadow-emerald-200 transition disabled:opacity-60"
        >
          {isPaying ? 'Processing...' : `Pay ₹${total.toLocaleString('en-IN')}`}
        </button>
      </div>
    </div>
  );
}
