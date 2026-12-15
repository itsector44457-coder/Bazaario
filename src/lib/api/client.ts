/**
 * API Client — typed fetch wrapper for the Bazaario backend.
 * Base URL is read from NEXT_PUBLIC_API_URL env var.
 */

export const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api/v1';

export const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ?? BASE_URL.replace(/\/api\/v1\/?$/, '');

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('bazaario_token');
}

export function setToken(token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('bazaario_token', token);
}

export function clearToken(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('bazaario_token');
}

export type QueryParams = Record<string, string | number | boolean | undefined | null>;

interface RequestOptions extends RequestInit {
  params?: QueryParams;
}

async function rawFetch(path: string, options: RequestOptions = {}, retried = false): Promise<Response> {
  const { params, headers, body, ...rest } = options;

  let url = `${BASE_URL}${path}`;
  if (params) {
    const qs = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&');
    if (qs) url += `?${qs}`;
  }

  const token = getToken();
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const response = await fetch(url, {
    ...rest,
    body,
    credentials: 'include',
    headers: {
      ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers as Record<string, string>),
    },
  });

  if (response.status === 401 && path !== '/auth/refresh' && !retried) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      return rawFetch(path, options, true);
    }
    clearToken();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('bazaario:logout'));
    }
    throw new ApiError(401, 'UNAUTHORIZED', 'Session expired. Please log in again.');
  }

  if (!response.ok) {
    let code = 'UNKNOWN_ERROR';
    let message = `HTTP ${response.status}`;
    try {
      const errBody = (await response.json()) as {
        error?: { code?: string; message?: string };
      };
      code = errBody.error?.code ?? code;
      message = errBody.error?.message ?? message;
    } catch {
      // ignore parse error
    }
    throw new ApiError(response.status, code, message);
  }

  return response;
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await rawFetch(path, options);
  if (response.status === 204) return undefined as unknown as T;
  const json = (await response.json()) as { data: T };
  return json.data;
}

export async function apiFetchWithMeta<T>(
  path: string,
  options: RequestOptions = {}
): Promise<{ data: T; meta: PaginationMeta }> {
  const response = await rawFetch(path, options);
  if (response.status === 204) {
    return {
      data: undefined as unknown as T,
      meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
    };
  }
  const json = (await response.json()) as { data: T; meta?: PaginationMeta };
  return {
    data: json.data,
    meta: json.meta ?? {
      page: 1,
      limit: 20,
      total: Array.isArray(json.data) ? json.data.length : 0,
      totalPages: 1,
    },
  };
}

async function tryRefreshToken(): Promise<boolean> {
  try {
    const response = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!response.ok) return false;
    const json = (await response.json()) as {
      data: { accessToken: string };
    };
    setToken(json.data.accessToken);
    return true;
  } catch {
    return false;
  }
}
