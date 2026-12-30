'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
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

// ─── Floating Categories button (draggable) ───────────────────────────────────

interface FloatPos {
  x: number;
  y: number;
}

const FAB_STORAGE_KEY = 'bazaario:categories-fab-pos-v2';
let storedFabPosCache: FloatPos | null | undefined;

function readStoredFabPos(): FloatPos | null {
  if (storedFabPosCache !== undefined) return storedFabPosCache;
  try {
    const raw = localStorage.getItem(FAB_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<FloatPos>) : null;
    if (parsed && Number.isFinite(parsed.x) && Number.isFinite(parsed.y)) {
      const vw = typeof window !== 'undefined' ? window.innerWidth : 400;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
      storedFabPosCache = {
        x: Math.min(Math.max(Number(parsed.x), 8), Math.max(8, vw - 56 - 8)),
        y: Math.min(Math.max(Number(parsed.y), 8), Math.max(8, vh - 56 - 8)),
      };
    } else {
      storedFabPosCache = null;
    }
  } catch {
    storedFabPosCache = null;
  }
  return storedFabPosCache;
}

const emptySubscribe = () => () => {};
const getServerFabPos = () => null;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/**
 * Floating Categories button — screen par tairta hai, user isey **drag karke
 * jahan chahe rakh sakta hai** (chhodne par left/right edge se chipak jata hai,
 * position yaad rehti hai). Simple tap drawer kholta hai.
 * Default jagah bottom-nav (h-16 + safe-area) ke upar right side hai; tablet par bhi dikhta hai (`lg:hidden` tak).
 */
export function FloatingCategoryButton({
  onClick,
  activeCategoryId,
}: {
  onClick: () => void;
  activeCategoryId?: string;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);
  const [dragPos, setDragPos] = useState<FloatPos | null>(null);
  const wasDraggedRef = useRef(false);
  const storedPos = useSyncExternalStore(emptySubscribe, readStoredFabPos, getServerFabPos);
  const pos = dragPos ?? storedPos;

  const activeItem = activeCategoryId
    ? CATEGORY_ICON_ITEMS.find((item) => item.id === activeCategoryId)
    : undefined;

  const buttonSize = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    return { width: rect?.width ?? 56, height: rect?.height ?? 56 };
  };

  const clampPos = (next: FloatPos): FloatPos => {
    const { width, height } = buttonSize();
    return {
      x: clamp(next.x, 8, window.innerWidth - width - 8),
      y: clamp(next.y, 8, window.innerHeight - height - 8),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    wasDraggedRef.current = false;
    const rect = e.currentTarget.getBoundingClientRect();
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos?.x ?? rect.left,
      originY: pos?.y ?? rect.top,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) > 6) { drag.moved = true; wasDraggedRef.current = true; }
    if (drag.moved) {
      setDragPos(clampPos({ x: drag.originX + dx, y: drag.originY + dy }));
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag || e.pointerId !== drag.pointerId || !drag.moved) return;
    // Chhodne par nazdeek wale left/right edge se chipka do
    const { width } = buttonSize();
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const snapped = clampPos({
      x: centerX < window.innerWidth / 2 ? 8 : window.innerWidth - width - 8,
      y: rect.top,
    });
    setDragPos(snapped);
    storedFabPosCache = snapped;
    try {
      localStorage.setItem(FAB_STORAGE_KEY, JSON.stringify(snapped));
    } catch {
      // storage unavailable — position is session ke liye state me hi rahegi
    }
  };

  const handleClick = () => {
    // Drag ke baad click fire hota hai — use rokna hai, drawer sirf tap se khule
    if (wasDraggedRef.current) {
      wasDraggedRef.current = false;
      return;
    }
    onClick();
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      aria-label={`Open categories${activeItem ? ` — ${activeItem.name} selected` : ''} (drag karke move bhi kar sakte ho)`}
      title="Categories — drag karke move karo"
      style={pos ? { left: pos.x, top: pos.y } : undefined}
      className={`fixed z-40 flex h-14 w-14 shrink-0 cursor-grab touch-none items-center justify-center rounded-full bg-[#059669] text-white shadow-xl shadow-emerald-900/30 ring-1 ring-white/40 transition select-none active:scale-95 active:cursor-grabbing lg:hidden ${
        pos ? '' : 'right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))]'
      }`}
    >
      <LayoutGrid className="h-6 w-6 shrink-0" />
      {activeItem && (
        <span className="absolute top-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-white bg-amber-400" aria-hidden="true" />
      )}
    </button>
  );
}
