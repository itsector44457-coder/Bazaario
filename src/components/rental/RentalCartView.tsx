'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Trash2, Package, ShoppingBag, ArrowRight, ShieldCheck } from 'lucide-react';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import {
  usePlaceRentalOrder,
  useRentalCart,
  useRemoveRentalCartItem,
} from '@/lib/hooks/useRental';
import { useAuthStore } from '@/lib/store/authStore';

export default function RentalCartView() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { data: items = [], isLoading, isError, error, refetch } = useRentalCart();
  const removeItem = useRemoveRentalCartItem();
  const placeOrder = usePlaceRentalOrder();
  const [feedback, setFeedback] = useState<string | null>(null);

  const rentSubtotal = items.reduce(
    (sum, item) => sum + Number(item.price_per_day) * Number(item.days) * Number(item.quantity),
    0
  );
  const depositTotal = items.reduce(
    (sum, item) => sum + Number(item.deposit ?? 0) * Number(item.quantity),
    0
  );
  const totalPayable = rentSubtotal + depositTotal;

  const handleCheckout = async () => {
    setFeedback(null);
    try {
      const order = await placeOrder.mutateAsync({});
      router.push(order?.id ? `/rental/success?id=${encodeURIComponent(order.id)}` : '/rental/success');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to place rental order.');
    }
  };

  const handleRemove = async (id: string) => {
    setFeedback(null);
    try {
      await removeItem.mutateAsync(id);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to remove item.');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col antialiased">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6 flex-1">
        <div className="flex items-center justify-between pb-3 border-b border-gray-200/80">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Rental Cart ({items.length})
          </h1>
          <Link href="/rental" className="text-xs font-bold text-[#059669] hover:underline">
            Browse rentals
          </Link>
        </div>

        {!isAuthenticated ? (
          <div className="bg-white rounded-3xl border border-gray-200/80 p-12 text-center space-y-3">
            <ShoppingBag className="w-10 h-10 text-gray-300 mx-auto" />
            <h2 className="text-lg font-black text-gray-950">Sign in to manage your rental cart</h2>
            <p className="text-xs text-gray-500">Your selected rental items are saved to your account.</p>
            <Link
              href="/login?redirect=/rental/cart"
              className="inline-flex items-center gap-2 rounded-xl bg-[#059669] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#047857]"
            >
              Sign in
            </Link>
          </div>
        ) : isLoading ? (
          <div className="h-64 rounded-3xl bg-white border border-gray-100 animate-pulse" />
        ) : isError ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
            <p>{error instanceof Error ? error.message : 'Unable to load rental cart.'}</p>
            <button type="button" onClick={() => refetch()} className="mt-2 font-bold underline">
              Try again
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-200/80 p-12 text-center space-y-3">
            <ShoppingBag className="w-10 h-10 text-gray-300 mx-auto" />
            <h2 className="text-lg font-black text-gray-950">Your rental cart is empty</h2>
            <p className="text-xs text-gray-500">Add equipment or items from local shops to book a rental.</p>
            <Link
              href="/rental"
              className="inline-flex items-center gap-2 rounded-xl bg-[#059669] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#047857]"
            >
              <span>Browse rentals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-4">
              {feedback && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                  {feedback}
                </div>
              )}

              {items.map((item) => {
                const lineRent = Number(item.price_per_day) * Number(item.days) * Number(item.quantity);
                const lineDeposit = Number(item.deposit ?? 0) * Number(item.quantity);
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-3xl border border-gray-200/80 p-5 flex items-center justify-between gap-4 shadow-2xs"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-20 h-20 rounded-2xl bg-[#edf5f0] border border-gray-100 overflow-hidden relative shrink-0 flex items-center justify-center">
                        {item.images?.[0] ? (
                          <Image src={item.images[0]} alt={item.name} fill className="object-cover" />
                        ) : (
                          <Package className="w-7 h-7 text-emerald-700/30" />
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <h3 className="text-sm font-black text-slate-900 truncate">{item.name}</h3>
                        {item.shop_name && (
                          <p className="text-xs text-gray-500 truncate">{item.shop_name}</p>
                        )}
                        <p className="text-xs text-gray-600 font-medium">
                          ₹{Number(item.price_per_day).toLocaleString('en-IN')}/day · {item.days} day{item.days === 1 ? '' : 's'} · Qty {item.quantity}
                        </p>
                        {lineDeposit > 0 && (
                          <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3" />
                            Deposit: ₹{lineDeposit.toLocaleString('en-IN')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0 space-y-2">
                      <p className="text-base font-black text-slate-950">
                        ₹{(lineRent + lineDeposit).toLocaleString('en-IN')}
                      </p>
                      <button
                        type="button"
                        disabled={removeItem.isPending}
                        onClick={() => handleRemove(item.id)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-4 bg-white rounded-3xl border border-gray-200/80 p-5 space-y-4 shadow-2xs">
              <h2 className="text-base font-black text-slate-900">Booking Summary</h2>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Rental charges</span>
                  <span className="font-bold text-gray-900">₹{rentSubtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Refundable deposit</span>
                  <span className="font-bold text-gray-900">₹{depositTotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="pt-2 border-t border-gray-200 flex justify-between text-sm font-black text-gray-950">
                  <span>Total payable</span>
                  <span className="text-[#059669]">₹{totalPayable.toLocaleString('en-IN')}</span>
                </div>
              </div>
              <button
                type="button"
                disabled={placeOrder.isPending}
                onClick={handleCheckout}
                className="w-full rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-white py-3 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{placeOrder.isPending ? 'Booking...' : 'Confirm Rental Booking'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
