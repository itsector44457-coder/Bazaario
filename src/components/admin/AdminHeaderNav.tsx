'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ChevronDown, LayoutDashboard, LogOut, Menu, Store } from 'lucide-react';
import NotificationBell from '@/components/shared/NotificationBell';
import { useAuthStore } from '@/lib/store/authStore';
import { logout } from '@/lib/api/auth';

interface AdminHeaderNavProps {
  onOpenMobileMenu?: () => void;
  onOpenSidebar?: () => void;
  className?: string;
}

export default function AdminHeaderNav({
  onOpenMobileMenu,
  onOpenSidebar,
  className = '',
}: AdminHeaderNavProps) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const handleOpen = onOpenMobileMenu || onOpenSidebar;
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const displayName = user?.name || 'Admin';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    if (menuOpen) document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    clearAuth();
    router.push('/admin/login');
  };

  return (
    <header
      className={`sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-4 sm:px-6 ${className}`}
    >
      {/* Left: Mobile trigger + Date */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={handleOpen}
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          aria-label="Open admin sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        <p className="truncate text-[13px] font-medium text-slate-500">{today}</p>
      </div>

      {/* Right: Notification Bell + Admin Profile Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <NotificationBell />

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 transition hover:bg-slate-50 cursor-pointer"
          >
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-emerald-50 text-xs font-bold text-[#047857]">
              {user?.avatar_url ? (
                <Image
                  src={user.avatar_url}
                  alt={displayName}
                  fill
                  unoptimized
                  sizes="36px"
                  className="object-cover"
                />
              ) : (
                initials || 'AD'
              )}
            </div>
            <div className="hidden text-left leading-tight sm:block">
              <p className="text-[13px] font-semibold text-slate-900">{displayName}</p>
              <p className="text-[11px] font-medium text-slate-500">Platform admin</p>
            </div>
            <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl z-40">
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <LayoutDashboard className="h-4 w-4 text-slate-400" />
                Dashboard
              </Link>
              <Link
                href="/admin/approvals"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Store className="h-4 w-4 text-slate-400" />
                Shop approvals
              </Link>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
