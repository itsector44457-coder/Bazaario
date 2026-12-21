'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, LogIn, Loader2 } from 'lucide-react';
import DeliveryAddressSection from './DeliveryAddressSection';
import PaymentMethodSection, { PaymentMethod } from './PaymentMethodSection';
import CheckoutOrderSummary, { CheckoutItem } from './CheckoutOrderSummary';
import { useMarketplaceCart } from '@/lib/hooks/useCart';
import { useAddresses } from '@/lib/hooks/useUsers';
import { usePlaceOrder } from '@/lib/hooks/useOrders';
import { createPayUOrder } from '@/lib/api/orders';
import { useAuthStore } from '@/lib/store/authStore';
import type { PayUOrderResponse } from '@/lib/api/types';

export default function CheckoutView() {
  const router = useRouter();
  const cart = useMarketplaceCart();
  const { user, isAuthenticated } = useAuthStore();
  const { data: addresses } = useAddresses();
  const placeOrderMutation = usePlaceOrder();
  const formRef = useRef<HTMLFormElement>(null);
  const payuDataRef = useRef<PayUOrderResponse | null>(null);

  const [selectedAddressId, setSelectedAddressId] = useState('home');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('online');
  const [couponState, setCouponState] = useState<{ code: string; discount: number }>({
    code: '',
    discount: 0,
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = sessionStorage.getItem('bazaario_coupon');
      if (!stored) return;
      try {
        const parsed: unknown = JSON.parse(stored);
        if (
          typeof parsed === 'object' &&
          parsed !== null &&
          'code' in parsed &&
          typeof parsed.code === 'string' &&
          'discount' in parsed &&
          typeof parsed.discount === 'number' &&
          Number.isFinite(parsed.discount) &&
          parsed.discount >= 0
        ) {
          setCouponState({ code: parsed.code, discount: parsed.discount });
          return;
        }
        sessionStorage.removeItem('bazaario_coupon');
        setErrorMsg('Saved coupon data was invalid. Please apply the coupon again.');
      } catch {
        sessionStorage.removeItem('bazaario_coupon');
        setErrorMsg('Saved coupon data could not be read. Please apply the coupon again.');
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Auto-submit PayU form when data is ready
  useEffect(() => {
    const payuData = payuDataRef.current;
    const form = formRef.current;
    if (payuData && form) {
      const timer = setTimeout(() => {
        form.submit();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [payuDataRef.current]);

  const checkoutItems: CheckoutItem[] = cart.items.map((item) => ({
    id: item.product_id,
    name: item.name,
    store: item.shop_name || 'Shop details unavailable',
    quantity: item.quantity,
    price: Number(item.price),
    image: item.image,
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
      router.push('/login');
      return;
    }
    if (cart.items.length === 0) {
      setErrorMsg('Your cart is empty. Add items before checking out.');
      return;
    }
    const chosenAddr = addresses?.find((a) => a.id === selectedAddressId) ?? addresses?.[0];
    if (!chosenAddr) {
      setErrorMsg('Add a delivery address before placing your order.');
      return;
    }

    setIsPaying(true);
    try {
      const addressSnapshot = {
        label: chosenAddr.label,
        name: user?.name || 'Customer',
        phone: user?.phone || '',
        address_line: chosenAddr.address_line,
        city: chosenAddr.city,
        pincode: chosenAddr.pincode,
        instructions: deliveryInstructions,
      };

      const order = await placeOrderMutation.mutateAsync({
        payment_method: selectedMethod === 'cod' ? 'cod' : 'payu',
        address_snapshot: addressSnapshot,
        coupon_code: couponState.code || undefined,
      });

      if (selectedMethod === 'online') {
        const payuData = await createPayUOrder(order.id);
        payuDataRef.current = payuData;
        setIsPaying(false);
        return;
      }

      sessionStorage.removeItem('bazaario_coupon');
      router.push(`/order-success?id=${encodeURIComponent(order.id)}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      if (!payuDataRef.current) {
        setIsPaying(false);
      }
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

      {/* Hidden PayU form — submitted programmatically */}
      {payuDataRef.current && (
        <form
          ref={formRef}
          method="POST"
          action={payuDataRef.current.payu_base_url}
          style={{ display: 'none' }}
        >
          <input type="hidden" name="key" value={payuDataRef.current.key} />
          <input type="hidden" name="txnid" value={payuDataRef.current.txnid} />
          <input type="hidden" name="amount" value={payuDataRef.current.amount} />
          <input type="hidden" name="productinfo" value={String(payuDataRef.current.productinfo)} />
          <input type="hidden" name="firstname" value={payuDataRef.current.firstname} />
          <input type="hidden" name="email" value={payuDataRef.current.email} />
          <input type="hidden" name="phone" value={payuDataRef.current.phone} />
          <input type="hidden" name="surl" value={payuDataRef.current.surl} />
          <input type="hidden" name="furl" value={payuDataRef.current.furl} />
          <input type="hidden" name="hash" value={payuDataRef.current.hash} />
        </form>
      )}
    </div>
  );
}
