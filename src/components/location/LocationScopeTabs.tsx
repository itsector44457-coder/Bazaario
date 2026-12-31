'use client';

import React from 'react';
import { LayoutGrid, MapPin, Navigation } from 'lucide-react';
import { useLocationStore } from '@/lib/store/locationStore';
import { useShopStates } from '@/lib/hooks/useShops';

/**
 * Listing scope tabs: Nearby (default, nearest first) | All (everything
 * mixed) | one tab per state/UT from the City-List PDF map; states with
 * shops sort first, empty states follow alphabetically.
 */
export default function LocationScopeTabs({ className = '' }: { className?: string }) {
  const scope = useLocationStore((s) => s.scope);
  const setScope = useLocationStore((s) => s.setScope);
  const { data: states } = useShopStates();

  const chipClass = (active: boolean) =>
    `inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
      active
        ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
        : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:text-emerald-700'
    }`;

  return (
    <div
      id="location-scope-tabs"
      role="tablist"
      aria-label="Filter by location"
      className={`flex items-center gap-2 overflow-x-auto pb-1 ${className}`}
    >
      <button
        type="button"
        role="tab"
        aria-selected={scope === 'nearby'}
        onClick={() => setScope('nearby')}
        className={chipClass(scope === 'nearby')}
      >
        <Navigation className="h-3.5 w-3.5" />
        Nearby
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={scope === 'all'}
        onClick={() => setScope('all')}
        className={chipClass(scope === 'all')}
      >
        <LayoutGrid className="h-3.5 w-3.5" />
        All
      </button>
      {(states ?? []).map((s) => (
        <button
          key={s.state}
          type="button"
          role="tab"
          aria-selected={scope === s.state}
          onClick={() => setScope(s.state)}
          className={chipClass(scope === s.state)}
        >
          <MapPin className="h-3.5 w-3.5" />
          {s.state}
        </button>
      ))}
    </div>
  );
}
