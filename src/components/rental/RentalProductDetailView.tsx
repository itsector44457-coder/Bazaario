'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import {
  Calendar,
  MapPin,
  Package,
  Plus,
  Minus,
  ShieldCheck,
  ShoppingCart,
  Store,
  ArrowRight,
} from 'lucide-react';
import { useAddToRentalCart, useRental, useRentals } from '@/lib/hooks/useRental';
import { useAuthStore } from '@/lib/store/authStore';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';

export default function RentalProductDetailView() {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const { data: rentalsData, isLoading: listLoading, isError: listError, error: listErr, refetch } = useRentals({ limit: 24 });
  const rentals = rentalsData?.rentals ?? [];
  const activeRentalId = params?.id || '';
  const { data: singleRental, isLoading: detailLoading } = useRental(activeRentalId);

  const rental = activeRentalId ? singleRental : rentals[0];
  const addToRentalCart = useAddToRentalCart();

  const [days, setDays] = useState(1);
  const [quantity, setQuantity] = useState(1);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const isLoading = activeRentalId ? detailLoading : listLoading;

  const handleAddToCart = async () => {
    if (!rental) return;
    if (!isAuthenticated) {
      router.push(`/login?redirect=${encodeURIComponent(activeRentalId ? `/rental/${activeRentalId}` : '/rental')}`);
      return;
    }
    setFeedback(null);
    try {
      await addToRentalCart.mutateAsync({
        rental_item_id: rental.id,
        days,
        quantity,
      });
      setFeedback({ type: 'ok', text: 'Added to your rental cart.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to add rental item to cart.',
      });
    }
  };

  const images = rental?.images ?? [];
  const activeImage = images[activeImgIdx] || images[0];
  const rentSubtotal = rental ? Number(rental.price_per_day) * days * quantity : 0;
  const depositTotal = rental ? Number(rental.deposit ?? 0) * quantity : 0;
  const grandTotal = rentSubtotal + depositTotal;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col antialiased">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-[#059669]">
              Bazaario Rentals
            </p>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {activeRentalId && rental ? rental.name : 'Rent from local shops'}
            </h1>
          </div>
          <Link
            href="/rental/cart"
            className="self-start sm:self-auto inline-flex items-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold text-gray-800 hover:bg-gray-50"
          >
            <ShoppingCart className="w-4 h-4 text-[#059669]" />
            <span>View rental cart</span>
          </Link>
        </div>

        {listError && !activeRentalId && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
            <p>{listErr instanceof Error ? listErr.message : 'Unable to load rental listings.'}</p>
            <button type="button" onClick={() => refetch()} className="mt-2 font-bold underline">
              Try again
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 h-96 rounded-3xl bg-white border border-gray-100 animate-pulse" />
            <div className="lg:col-span-5 h-96 rounded-3xl bg-white border border-gray-100 animate-pulse" />
          </div>
        ) : !rental ? (
          <div className="bg-white rounded-3xl border border-gray-200/80 p-12 text-center space-y-3">
            <Package className="w-10 h-10 text-gray-300 mx-auto" />
            <h2 className="text-lg font-black text-gray-950">No rental items listed yet</h2>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              Approved local shops can list equipment and items for rent through the Bazaario API. Check back soon or explore products to buy.
            </p>
            <Link
              href="/search"
              className="inline-flex items-center gap-2 rounded-xl bg-[#059669] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#047857]"
            >
              <span>Browse marketplace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Gallery + details */}
            <div className="lg:col-span-7 space-y-5">
              <div className="bg-white rounded-3xl border border-gray-200/80 p-4 sm:p-6 shadow-2xs space-y-4">
                <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#edf5f0] flex items-center justify-center">
                  {activeImage ? (
                    <Image
                      src={activeImage}
                      alt={rental.name}
                      fill
                      className="object-contain p-4"
                    />
                  ) : (
                    <Package className="w-16 h-16 text-emerald-700/25" />
                  )}
                </div>

                {images.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto">
                    {images.map((url, idx) => (
                      <button
                        key={`${url}-${idx}`}
                        type="button"
                        onClick={() => setActiveImgIdx(idx)}
                        className={`relative w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 ${
                          idx === activeImgIdx ? 'border-[#059669]' : 'border-gray-200'
                        }`}
                      >
                        <Image src={url} alt={`${rental.name} ${idx + 1}`} fill className="object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-3xl border border-gray-200/80 p-5 sm:p-6 shadow-2xs space-y-3">
                <h2 className="text-base font-black text-gray-950">About this rental</h2>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {rental.description || 'No additional description provided by the shop.'}
                </p>
                <div className="pt-3 border-t border-gray-100 flex flex-wrap gap-4 text-xs text-gray-600">
                  {rental.shop_name && (
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Store className="w-3.5 h-3.5 text-[#059669]" />
                      {rental.shop_name}
                    </span>
                  )}
                  {(rental.shop_address || rental.shop_city) && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#059669]" />
                      {[rental.shop_address, rental.shop_city].filter(Boolean).join(', ')}
                    </span>
                  )}
                  {rental.available_from && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#059669]" />
                      Available from {new Date(rental.available_from).toLocaleDateString('en-IN')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Booking panel */}
            <div className="lg:col-span-5 bg-white rounded-3xl border border-gray-200/80 p-5 sm:p-6 shadow-2xs space-y-5 lg:sticky lg:top-20">
              <div>
                <h2 className="text-xl font-black text-slate-900">{rental.name}</h2>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-black text-[#059669]">
                    ₹{Number(rental.price_per_day).toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-bold text-gray-500">/ day</span>
                </div>
                {Number(rental.deposit ?? 0) > 0 && (
                  <p className="text-xs text-gray-500 mt-1 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
                    Refundable deposit: ₹{Number(rental.deposit).toLocaleString('en-IN')} per unit
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">Duration (days)</label>
                  <div className="flex items-center justify-between border border-gray-200 rounded-xl p-1 bg-slate-50">
                    <button
                      type="button"
                      onClick={() => setDays((d) => Math.max(1, d - 1))}
                      className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-700"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-sm font-black text-slate-900">{days}</span>
                    <button
                      type="button"
                      onClick={() => setDays((d) => d + 1)}
                      className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-700"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">Quantity</label>
                  <div className="flex items-center justify-between border border-gray-200 rounded-xl p-1 bg-slate-50">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-700"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-sm font-black text-slate-900">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-700"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-[#f8faf9] rounded-2xl border border-gray-100 p-4 space-y-2 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Rental ({days}d × {quantity})</span>
                  <span className="font-bold text-gray-900">₹{rentSubtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Refundable deposit</span>
                  <span className="font-bold text-gray-900">₹{depositTotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="pt-2 border-t border-gray-200 flex justify-between text-sm font-black text-gray-950">
                  <span>Total payable</span>
                  <span className="text-[#059669]">₹{grandTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {feedback && (
                <div
                  className={`rounded-xl px-4 py-2.5 text-xs font-semibold border ${
                    feedback.type === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={addToRentalCart.isPending}
                  onClick={handleAddToCart}
                  className="w-full rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-white py-3 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>{addToRentalCart.isPending ? 'Adding...' : 'Add to rental cart'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/rental/cart')}
                  className="w-full rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 py-2.5 text-xs font-bold cursor-pointer"
                >
                  Go to rental cart
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Other available rentals */}
        {rentals.length > 1 && (
          <section className="space-y-4">
            <h2 className="text-lg font-black text-slate-900">All available rentals</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {rentals.map((item) => (
                <Link
                  key={item.id}
                  href={`/rental/${item.id}`}
                  className="bg-white rounded-2xl border border-gray-200/80 overflow-hidden hover:border-emerald-400 transition shadow-2xs"
                >
                  <div className="relative h-40 bg-[#edf5f0] flex items-center justify-center">
                    {item.images?.[0] ? (
                      <Image src={item.images[0]} alt={item.name} fill className="object-cover" />
                    ) : (
                      <Package className="w-10 h-10 text-emerald-700/25" />
                    )}
                  </div>
                  <div className="p-3.5 space-y-1">
                    <p className="text-xs font-bold text-slate-900 line-clamp-1">{item.name}</p>
                    <p className="text-[11px] text-gray-500 line-clamp-1">{item.shop_name || ''}</p>
                    <p className="text-sm font-black text-[#059669]">
                      ₹{Number(item.price_per_day).toLocaleString('en-IN')}/day
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
