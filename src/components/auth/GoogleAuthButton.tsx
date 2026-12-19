'use client';

import { GoogleLogin } from '@react-oauth/google';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { UserRole } from './RoleSelector';
import * as authApi from '@/lib/api/auth';
import { useAuthStore } from '@/lib/store/authStore';
import { useSellerSignupStore } from '@/lib/store/sellerSignupStore';
import { syncGuestCartToServer } from '@/lib/hooks/useCart';

interface GoogleAuthButtonProps {
  role: Exclude<UserRole, 'admin'>;
  intent?: 'login' | 'signup';
  onSuccess?: (role: UserRole) => void;
}

const redirects = {
  shopper: '/',
  seller: '/seller/products',
} as const;

function readGoogleProfile(idToken: string): { name: string; email: string } {
  const payload = idToken.split('.')[1];
  if (!payload) throw new Error('Google returned an invalid sign-in credential.');

  const normalizedPayload = payload.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(normalizedPayload);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  const claims = JSON.parse(new TextDecoder().decode(bytes)) as {
    name?: unknown;
    email?: unknown;
  };

  if (typeof claims.email !== 'string' || !claims.email) {
    throw new Error('Google did not provide an email address.');
  }

  return {
    name: typeof claims.name === 'string' ? claims.name : '',
    email: claims.email,
  };
}

export default function GoogleAuthButton({
  role,
  intent = 'login',
  onSuccess,
}: GoogleAuthButtonProps) {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const startGoogleSignup = useSellerSignupStore((state) => state.startGoogleSignup);
  const [error, setError] = useState<string | null>(null);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  const handleSuccess = async (credential?: string) => {
    if (!credential) {
      setError('Google did not return a sign-in credential. Please try again.');
      return;
    }

    setError(null);
    try {
      if (role === 'seller' && intent === 'signup') {
        const profile = readGoogleProfile(credential);
        await authApi.logout();
        clearAuth();
        startGoogleSignup({ idToken: credential, ...profile });
        router.push('/seller-registration');
        return;
      }

      const auth = await authApi.googleLogin(credential, role);
      if (auth.user.role !== role) {
        throw new Error('This account cannot sign in through this portal.');
      }
      setAuth(auth.user, auth.accessToken);
      if (onSuccess) onSuccess(role);
      else router.push(redirects[role]);
      if (role === 'shopper') {
        void syncGuestCartToServer().catch((syncError) => {
          console.error('Failed to sync guest cart after Google sign-in', syncError);
        });
      }
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Google sign-in failed.');
    }
  };

  if (!clientId) {
    return (
      <p className="text-center text-xs text-amber-700" role="status">
        Google sign-in is unavailable until it is configured.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={(response) => void handleSuccess(response.credential)}
          onError={() => setError('Google sign-in failed. Please try again.')}
          text="continue_with"
          shape="rectangular"
          width="320"
        />
      </div>
      {error && (
        <p className="text-center text-xs font-medium text-rose-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
