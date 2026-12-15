'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface LocationState {
  location: string;
  setLocation: (location: string) => void;
}

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      location: 'Andheri West, Mumbai',
      setLocation: (location) => set({ location }),
    }),
    { name: 'bazaario_location' }
  )
);
