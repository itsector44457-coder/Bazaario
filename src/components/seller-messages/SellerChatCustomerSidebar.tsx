'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ClipboardList, MessageSquare, Store, X } from 'lucide-react';

interface SellerChatCustomerSidebarProps {
  name: string;
  avatar?: string | null;
  /** ISO timestamp of the first message in this thread */
  startedAt?: string | null;
  messageCount: number;
  unreadCount: number;
  shopId?: string | null;
  onClose?: () => void;
  className?: string;
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function SellerChatCustomerSidebar({
  name,
  avatar,
  startedAt,
  messageCount,
  unreadCount,
  shopId,
  onClose,
  className = '',
}: SellerChatCustomerSidebarProps) {
  const rows = [
    { label: 'Conversation started', value: formatDate(startedAt) },
    { label: 'Messages in thread', value: String(messageCount) },
    { label: 'Unread from customer', value: String(unreadCount) },
  ];

  return (
    <div className={`flex h-full flex-col bg-white ${className}`}>
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3.5">
        <span className="text-[11px] font-black uppercase tracking-wider text-gray-400">
          Customer
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="space-y-5 overflow-y-auto px-4 py-5">
        <div className="flex flex-col items-center text-center">
          {avatar ? (
            <Image
              src={avatar}
              alt={name}
              width={64}
              height={64}
              className="h-16 w-16 rounded-full object-cover ring-1 ring-gray-200"
            />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-xl font-extrabold text-emerald-700 ring-1 ring-emerald-200">
              {name.charAt(0)?.toUpperCase() ?? '?'}
            </span>
          )}
          <p className="mt-3 max-w-full truncate text-[15px] font-extrabold text-gray-900">{name}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-gray-400">
            <MessageSquare className="h-3.5 w-3.5" />
            Chatting with your store
          </p>
        </div>

        <dl className="divide-y divide-gray-100 rounded-2xl border border-gray-200">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3 px-4 py-3">
              <dt className="text-[13px] font-medium text-gray-500">{row.label}</dt>
              <dd className="text-[13px] font-bold text-gray-900">{row.value}</dd>
            </div>
          ))}
        </dl>

        <div className="space-y-2.5">
          <Link
            href="/seller/orders"
            className="flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-gray-800"
          >
            <ClipboardList className="h-4 w-4" />
            View orders
          </Link>
          {shopId && (
            <Link
              href={`/shop/${shopId}`}
              className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold text-gray-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
            >
              <Store className="h-4 w-4" />
              View your storefront
            </Link>
          )}
        </div>

        <p className="text-center text-[11px] font-medium leading-relaxed text-gray-400">
          You only see details from this conversation. Customers&apos; private information is
          never shown here.
        </p>
      </div>
    </div>
  );
}
