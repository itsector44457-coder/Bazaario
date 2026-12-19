'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell,
  CheckCheck,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotificationCount,
} from '@/lib/hooks/useNotifications';
import { useAuthStore } from '@/lib/store/authStore';
import type { Notification } from '@/lib/api/types';

function formatRelativeTime(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function getNotificationMeta(n: Notification): {
  title: string;
  message: string;
  href?: string;
  icon: React.ElementType;
  tone: string;
} {
  const p = (n.payload ?? {}) as Record<string, unknown>;
  const title = String(p.title ?? n.type.replace(/_/g, ' '));
  const message = String(p.message ?? '');
  const href = typeof p.href === 'string' ? p.href : undefined;

  switch (n.type) {
    case 'new_order':
      return { title, message, href, icon: ShoppingBag, tone: 'bg-emerald-50 text-emerald-600' };
    case 'order_placed':
    case 'order_status_updated':
      return { title, message, href, icon: Package, tone: 'bg-blue-50 text-blue-600' };
    case 'order_cancelled':
      return { title, message, href, icon: XCircle, tone: 'bg-rose-50 text-rose-600' };
    case 'shop_approved':
    case 'shop_application_submitted':
    case 'new_shop_application':
      return { title, message, href, icon: Store, tone: 'bg-amber-50 text-amber-600' };
    case 'shop_rejected':
    case 'shop_suspended':
    case 'product_moderated':
      return { title, message, href, icon: ShieldCheck, tone: 'bg-rose-50 text-rose-600' };
    case 'payout_processed':
      return { title, message, href, icon: Wallet, tone: 'bg-violet-50 text-violet-600' };
    default:
      return { title, message, href, icon: Sparkles, tone: 'bg-slate-100 text-slate-600' };
  }
}

export default function NotificationBell({ className = '' }: { className?: string }) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const { data: unreadCount = 0 } = useUnreadNotificationCount();
  const { data: feed, isLoading } = useNotifications({ limit: 12 });
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  if (!isAuthenticated) return null;

  const notifications = feed?.notifications ?? [];

  const handleItemClick = (item: Notification) => {
    if (!item.is_read) {
      markRead.mutate(item.id);
    }
    const meta = getNotificationMeta(item);
    setOpen(false);
    if (meta.href) {
      router.push(meta.href);
    }
  };

  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifications"
        className="relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
      >
        <Bell className="h-[18px] w-[18px] stroke-[2]" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl z-50">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
              <p className="text-[11px] text-slate-500">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={markAllRead.isPending}
                onClick={() => markAllRead.mutate()}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#059669] hover:bg-emerald-50 transition cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {isLoading ? (
              <div className="p-6 text-center text-xs text-slate-400">Loading notifications…</div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center">
                <Bell className="mx-auto h-7 w-7 text-slate-300" />
                <p className="mt-2 text-xs font-semibold text-slate-700">No notifications yet</p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Order updates, approvals, and alerts appear here.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const meta = getNotificationMeta(item);
                const Icon = meta.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleItemClick(item)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 cursor-pointer ${
                      item.is_read ? 'bg-white' : 'bg-emerald-50/40'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${meta.tone}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900 line-clamp-1">
                          {meta.title}
                        </p>
                        <span className="shrink-0 text-[10px] text-slate-400">
                          {formatRelativeTime(item.created_at)}
                        </span>
                      </div>
                      {meta.message && (
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-500 line-clamp-2">
                          {meta.message}
                        </p>
                      )}
                    </div>
                    {!item.is_read && (
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#059669]" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
