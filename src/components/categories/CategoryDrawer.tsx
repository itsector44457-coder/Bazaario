'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, LayoutGrid, Menu, Tag, X } from 'lucide-react';
import CategoryIconCard from './CategoryIconCard';
import { CATEGORY_ICON_ITEMS } from './CategoryIconBar';

interface CategoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeCategoryId?: string;
  onSelectCategory?: (categoryId: string) => void;
}

/**
 * Mobile hamburger drawer — categories yahan rehti hain taaki home feed
 * beech me sticky chipki hui patti na dikhe.
 * Hamburger button (header) aur floating button dono isi drawer ko kholte hain,
 * user jab chahe khol/band kar sakta hai.
 */
export default function CategoryDrawer({
  isOpen,
  onClose,
  activeCategoryId = 'all',
  onSelectCategory,
}: CategoryDrawerProps) {
  // Drawer khula ho to peeche wali page scroll band rakho
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const handleSelect = (categoryId: string) => {
    onSelectCategory?.(categoryId);
    onClose();
  };

  return (
    <div
      className={`fixed inset-0 z-[60] ${isOpen ? '' : 'pointer-events-none'}`}
      role="dialog"
      aria-modal="true"
      aria-label="Categories"
      aria-hidden={!isOpen}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Panel — left se slide hota hai */}
      <aside
        className={`absolute left-0 top-0 flex h-dvh w-[86vw] max-w-[320px] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-[105%]'
        }`}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-4 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Menu className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <h2 className="text-[15px] font-black text-slate-900">Categories</h2>
              <p className="text-[11px] text-slate-400">Jo chahiye, yahan se chuno</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close categories"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Categories grid */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Shop by category
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {CATEGORY_ICON_ITEMS.map((item) => (
              <CategoryIconCard
                key={item.id}
                item={item}
                isActive={activeCategoryId === item.id}
                onClick={handleSelect}
              />
            ))}
          </div>
        </div>

        {/* Quick links */}
        <div className="shrink-0 space-y-1 border-t border-gray-100 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Link
            href="/search"
            onClick={onClose}
            className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 transition hover:bg-slate-50"
          >
            <span className="flex items-center gap-2.5">
              <LayoutGrid className="h-4 w-4 text-emerald-600" /> All Products
            </span>
            <ArrowRight className="h-4 w-4 text-slate-300" />
          </Link>
          <Link
            href="/deals"
            onClick={onClose}
            className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 transition hover:bg-slate-50"
          >
            <span className="flex items-center gap-2.5">
              <Tag className="h-4 w-4 text-emerald-600" /> Deals of the Day
            </span>
            <ArrowRight className="h-4 w-4 text-slate-300" />
          </Link>
        </div>
      </aside>
    </div>
  );
}

/**
 * Floating Categories button — mobile home screen par neeche-right tairta hai.
 * User jab chahe tap karke categories khol sakta hai, feed beech me chipki nahi rehti.
 * Bottom-nav (h-16 + safe-area) ke upar rakha hai taaki button uske peeche na chhipe.
 */
export function FloatingCategoryButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Open categories"
      className="fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] z-40 flex items-center gap-1.5 rounded-full bg-[#059669]/95 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-900/30 backdrop-blur transition active:scale-95 sm:hidden"
    >
      <LayoutGrid className="h-4 w-4" />
      Categories
    </button>
  );
}
