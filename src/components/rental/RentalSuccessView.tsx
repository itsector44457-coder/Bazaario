'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Printer, ArrowRight, Package } from 'lucide-react';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import { useRentalOrders } from '@/lib/hooks/useRental';

function RentalSuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('id') || '';
  const { data: orders = [], isLoading } = useRentalOrders();

  const order = (orderId ? orders.find((o) => o.id === orderId) : undefined) ?? orders[0];

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-16 w-full flex-1 flex flex-col items-center justify-center text-center space-y-6">
      <div className="w-16 h-16 rounded-full bg-[#059669] text-white flex items-center justify-center shadow-md">
        <CheckCircle2 className="w-9 h-9" />
      </div>

      {isLoading ? (
        <p className="text-sm text-gray-500">Loading booking details...</p>
      ) : !order ? (
        <div className="space-y-3">
          <h1 className="text-2xl font-black text-slate-900">No rental booking found</h1>
          <p className="text-xs text-gray-500">Book an item from our rental catalog to see confirmation details here.</p>
          <Link
            href="/rental"
            className="inline-flex items-center gap-2 rounded-xl bg-[#059669] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#047857]"
          >
            Browse rentals
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Rental Booking Confirmed
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Your rental request has been saved. Total amount:{' '}
              <strong className="text-slate-900">
                ₹{Number(order.total ?? 0).toLocaleString('en-IN')}
              </strong>
            </p>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#059669] hover:underline pt-1 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Receipt</span>
            </button>
          </div>

          <div className="w-full bg-white rounded-3xl border border-gray-200/80 shadow-2xs p-6 sm:p-8 text-left grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-slate-400 font-bold block mb-1">Booking ID</span>
              <span className="font-black text-slate-900 text-sm">
                #{order.id.slice(0, 8).toUpperCase()}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-bold block mb-1">Status</span>
              <span className="font-black text-[#059669] text-sm capitalize">
                {order.status}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-bold block mb-1">Item</span>
              <span className="font-bold text-slate-900 inline-flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#059669]" />
                {order.name || 'Rental item'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-bold block mb-1">Duration</span>
              <span className="font-bold text-slate-900">
                {order.days} day{order.days === 1 ? '' : 's'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-bold block mb-1">Deposit</span>
              <span className="font-bold text-slate-900">
                ₹{Number(order.deposit ?? 0).toLocaleString('en-IN')}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-bold block mb-1">Booked on</span>
              <span className="font-bold text-slate-900">
                {new Date(order.created_at).toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/rental"
              className="inline-flex items-center gap-2 rounded-xl bg-[#059669] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#047857]"
            >
              <span>Browse more rentals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/orders"
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-xs font-bold text-gray-800 hover:bg-gray-50"
            >
              My orders
            </Link>
          </div>
        </>
      )}
    </main>
  );
}

export default function RentalSuccessView() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col antialiased">
      <Navbar />
      <Suspense fallback={<div className="py-16 text-center text-sm text-gray-500">Loading booking...</div>}>
        <RentalSuccessContent />
      </Suspense>
      <Footer />
    </div>
  );
}
