'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ResolvedLocation {
  label: string;
  lat?: number | null;
  lng?: number | null;
  city?: string | null;
  pincode?: string | null;
}

interface LocationState {
  /** Human-readable label shown in the header ("Andheri West, Mumbai"). */
  location: string;
  /** GPS coordinates when the user detected/preset a location. */
  coords: { lat: number; lng: number } | null;
  city: string | null;
  pincode: string | null;
  /** Listing scope: 'nearby' | 'all' | <state name>. Defaults to nearby-first. */
  scope: string;
  setLocation: (location: string) => void;
  setResolvedLocation: (loc: ResolvedLocation) => void;
  setScope: (scope: string) => void;
}

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      location: 'Andheri West, Mumbai',
      coords: null,
      city: null,
      pincode: null,
      scope: 'nearby',
      setLocation: (location) => set({ location }),
      setResolvedLocation: (loc) =>
        set({
          location: loc.label,
          coords:
            loc.lat != null && loc.lng != null && Number.isFinite(Number(loc.lat)) && Number.isFinite(Number(loc.lng))
              ? { lat: Number(loc.lat), lng: Number(loc.lng) }
              : null,
          city: loc.city ?? null,
          pincode: loc.pincode ?? null,
        }),
      setScope: (scope) => set({ scope }),
    }),
    { name: 'bazaario_location' }
  )
);
