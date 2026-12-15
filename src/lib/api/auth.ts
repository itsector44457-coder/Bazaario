import { apiFetch, setToken, clearToken } from './client';
import type { AuthTokens, User } from './types';

export interface RegisterInput {
  name: string;
  email?: string;
  phone?: string;
  password: string;
  role?: 'shopper' | 'seller';
}

export interface LoginInput {
  identifier: string;
  password: string;
  role?: 'shopper' | 'seller' | 'admin';
}

export async function register(input: RegisterInput): Promise<AuthTokens> {
  const data = await apiFetch<AuthTokens>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  setToken(data.accessToken);
  return data;
}

export async function login(input: LoginInput): Promise<AuthTokens> {
  const data = await apiFetch<AuthTokens>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  setToken(data.accessToken);
  return data;
}

export async function sendOtp(phone: string): Promise<{ message: string; devOtp?: string }> {
  return apiFetch<{ message: string; devOtp?: string }>('/auth/login/otp/send', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });
}

export async function verifyOtp(
  phone: string,
  otp: string,
  role?: 'shopper' | 'seller' | 'admin'
): Promise<AuthTokens> {
  const data = await apiFetch<AuthTokens>('/auth/login/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ phone, otp, role }),
  });
  setToken(data.accessToken);
  return data;
}

export async function googleLogin(
  idToken: string,
  role: 'shopper' | 'seller' = 'shopper'
): Promise<AuthTokens> {
  const data = await apiFetch<AuthTokens>('/auth/login/google', {
    method: 'POST',
    body: JSON.stringify({ idToken, role }),
  });
  setToken(data.accessToken);
  return data;
}

export async function logout(): Promise<void> {
  await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
  clearToken();
}

export async function getMe(): Promise<User> {
  return apiFetch<User>('/users/me');
}
