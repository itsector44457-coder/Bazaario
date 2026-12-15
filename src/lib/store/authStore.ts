'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '../api/types';
import { clearToken, setToken } from '../api/client';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,

      setAuth: (user, token) => {
        setToken(token);
        set({ user, accessToken: token, isAuthenticated: true });
      },

      clearAuth: () => {
        clearToken();
        set({ user: null, accessToken: null, isAuthenticated: false });
      },
    }),
    {
      name: 'bazaario_auth',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
