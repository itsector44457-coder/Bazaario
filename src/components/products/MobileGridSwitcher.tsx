'use client';

import React, { useEffect, useState } from 'react';

export type MobileGridCols = 2 | 3 | 4;

const STORAGE_KEY = 'bazaario_mobile_grid_cols';

export function useMobileGridCols(defaultCols: MobileGridCols = 2) {
  const [cols, setCols] = useState<MobileGridCols>(defaultCols);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === '2' || saved === '3' || saved === '4') {
        setCols(Number(saved) as MobileGridCols);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const updateCols = (next: MobileGridCols) => {
    setCols(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      // ignore storage errors
    }
  };

  return [cols, updateCols] as const;
}

export function getMobileGridClass(cols: MobileGridCols, variant: 'trending' | 'search' = 'trending'): string {
  const mobilePart =
    cols === 4
      ? 'grid-cols-4 gap-1.5'
      : cols === 3
        ? 'grid-cols-3 gap-2'
        : 'grid-cols-2 gap-3';

  if (variant === 'search') {
    return `grid ${mobilePart} sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:gap-5`;
  }
  return `grid ${mobilePart} sm:grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] sm:gap-5`;
}

function GridDotsIcon({ cols }: { cols: MobileGridCols }) {
  return (
    <span
      aria-hidden="true"
      className="grid gap-[1.5px]"
      style={{ gridTemplateColumns: `repeat(${cols}, 3px)` }}
    >
      {Array.from({ length: cols * 2 }).map((_, idx) => (
        <span key={idx} className="h-[3.5px] w-[3px] rounded-[0.75px] bg-current" />
      ))}
    </span>
  );
}

export default function MobileGridSwitcher({
  cols,
  onChange,
  className = '',
}: {
  cols: MobileGridCols;
  onChange: (next: MobileGridCols) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label="Mobile product grid columns"
      className={`inline-flex sm:hidden items-center gap-0.5 rounded-xl border border-slate-200 bg-white p-1 shadow-xs shrink-0 ${className}`}
    >
      {([2, 3, 4] as MobileGridCols[]).map((option) => {
        const isActive = cols === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            aria-pressed={isActive}
            aria-label={`${option} products per row`}
            title={`${option} per row`}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-extrabold transition cursor-pointer ${
              isActive
                ? 'bg-[#059669] text-white shadow-2xs'
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <GridDotsIcon cols={option} />
            <span>{option}</span>
          </button>
        );
      })}
    </div>
  );
}
