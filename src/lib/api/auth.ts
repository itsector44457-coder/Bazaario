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
  role: 'shopper' | 'seller' | 'admin';
}

export type SellerApplicationDocumentType =
  | 'shop_front'
  | 'pan_card'
  | 'aadhaar_card'
  | 'bank_proof';

export interface GoogleSellerRegistrationInput {
  idToken: string;
  ownerPhone: string;
  termsAccepted: true;
  documents?: Partial<Record<SellerApplicationDocumentType, string>>;
  document_public_ids?: Partial<Record<SellerApplicationDocumentType, string>>;
  shop: {
    name: string;
    category: string;
    phone: string;
    address: string;
    city: string;
    pincode: string;
    open_time: string;
    close_time: string;
    has_delivery: boolean;
    has_pickup: boolean;
    pan_number: string;
    aadhaar_number: string;
    gstin?: string;
    bank_account: string;
    ifsc_code: string;
  };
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
  role: 'shopper' | 'seller' | 'admin'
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

export async function registerGoogleSeller(
  input: GoogleSellerRegistrationInput
): Promise<AuthTokens> {
  const data = await apiFetch<AuthTokens>('/auth/register/google/seller', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  setToken(data.accessToken);
  return data;
}

export async function uploadGoogleSellerDocument(
  idToken: string,
  docType: SellerApplicationDocumentType,
  file: File
): Promise<{ file_url: string; public_id?: string }> {
  const form = new FormData();
  form.append('idToken', idToken);
  form.append('doc_type', docType);
  form.append('file', file);
  return apiFetch<{ file_url: string; public_id?: string }>('/auth/register/google/seller/document', {
    method: 'POST',
    body: form,
  });
}

export async function logout(): Promise<void> {
  await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
  clearToken();
}

export async function getMe(): Promise<User> {
  return apiFetch<User>('/users/me');
}
