'use client';

import { create } from 'zustand';

interface PendingGoogleSellerSignup {
  idToken: string;
  name: string;
  email: string;
}

interface SellerSignupState {
  pendingGoogleSignup: PendingGoogleSellerSignup | null;
  startGoogleSignup: (signup: PendingGoogleSellerSignup) => void;
  clearGoogleSignup: () => void;
}

export const useSellerSignupStore = create<SellerSignupState>((set) => ({
  pendingGoogleSignup: null,
  startGoogleSignup: (pendingGoogleSignup) => set({ pendingGoogleSignup }),
  clearGoogleSignup: () => set({ pendingGoogleSignup: null }),
}));
