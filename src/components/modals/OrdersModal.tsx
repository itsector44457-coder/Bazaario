'use client';

import React, { useState } from 'react';
import { X, Package, CheckCircle2, Truck, ArrowRight, LogIn, FileText } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useOrders } from '@/lib/hooks/useOrders';
import { useAuthStore } from '@/lib/store/authStore';
import InvoiceModal from '@/components/orders/InvoiceModal';

interface OrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function OrdersModal({ isOpen, onClose }: OrdersModalProps) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { data, isLoading } = useOrders(1);
  const [invoiceOrderId, setInvoiceOrderId] = useState<string | null>(null);

  if (!isOpen) return null;

  const orders = data?.orders ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-xs" onClick={onClose} />

      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center">
              <Package className="w-5 h-5 text-[#084c37]" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-base">Your Orders & Tracking</h3>
              <p className="text-xs text-gray-400">Live updates from local neighborhood shops</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {!isAuthenticated ? (
            <div className="py-10 text-center space-y-3">
              <LogIn className="w-10 h-10 text-emerald-600 mx-auto" />
              <p className="text-sm font-bold text-gray-900">Sign in to view your live orders</p>
              <p className="text-xs text-gray-500">Track deliveries and order history synced to your account.</p>
              <Link
                href="/login"
                onClick={onClose}
                className="inline-flex items-center gap-2 bg-[#059669] text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-[#047857]"
              >
                Sign In Now <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : isLoading ? (
            <div className="py-12 text-center text-xs text-gray-500">Loading your orders...</div>
          ) : orders.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Package className="w-10 h-10 text-gray-300 mx-auto" />
              <p className="text-sm font-bold text-gray-800">No orders placed yet</p>
              <p className="text-xs text-gray-400">Add local products to your cart and place your first order.</p>
            </div>
          ) : (
            orders.map((order) => {
              const isDelivered = order.status === 'delivered';
              return (
                <div
                  key={order.id}
                  className="p-4 rounded-2xl border border-gray-100 bg-gray-50/40 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-gray-900">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span className="text-gray-300">•</span>
                      <span className="text-xs text-gray-500">
                        {new Date(order.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
                        isDelivered ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isDelivered ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Truck className="w-3.5 h-3.5 text-amber-600" />
                      )}
                      <span className="capitalize">{order.status.replace(/_/g, ' ')}</span>
                    </span>
                  </div>

                  <div className="space-y-2">
                    {(order.items ?? []).map((item) => (
                      <div key={item.id} className="flex items-center gap-3">
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-gray-100 shrink-0 flex items-center justify-center">
                          {item.image_url ? (
                            <Image
                              src={item.image_url}
                              alt={item.name}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <Package className="w-5 h-5 text-gray-300" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-gray-800 truncate">{item.name}</p>
                          <p className="text-[11px] text-gray-400">
                            Qty: {item.quantity} · ₹{Number(item.price).toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-gray-900">
                      Total: ₹{Number(order.total).toLocaleString('en-IN')}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setInvoiceOrderId(order.id)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#059669] hover:underline cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Invoice
                      </button>
                      <Link
                        href={`/order-tracking?id=${order.id}`}
                        onClick={onClose}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#059669] hover:underline"
                      >
                        Track Order <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
          <span className="text-xs text-gray-500">Full order history & invoices</span>
          <Link
            href="/orders"
            onClick={onClose}
            className="text-xs font-bold text-[#059669] hover:underline flex items-center gap-1"
          >
            View All Orders <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {invoiceOrderId && (
        <InvoiceModal
          orderId={invoiceOrderId}
          onClose={() => setInvoiceOrderId(null)}
        />
      )}
    </div>
  );
}
