import type { ApiEnvelope } from '@/types/cafe';

/**
 * 统一环境变量读取：
 * - VITE_USE_MOCK=true  -> 零配置演示模式
 * - VITE_USE_MOCK=false -> 直连 FastAPI /api/v1/
 */
export const USE_MOCK_MODE = (import.meta.env.VITE_USE_MOCK ?? 'true').toLowerCase() !== 'false';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000').replace(
  /\/+$/,
  ''
);

const TOKEN_STORAGE_KEY = 'cafeatlas_admin_jwt';

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // ignore storage errors
  }
}

export function clearAuthToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { requireAuth?: boolean } = {}
): Promise<T> {
  const { requireAuth = false, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);
  if (!headers.has('Content-Type') && rest.body && !(rest.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (requireAuth) {
    const token = getAuthToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const fullUrl = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const response = await fetch(fullUrl, {
    ...rest,
    headers,
  });

  if (!response.ok) {
    let detail = `请求失败 (${response.status})`;
    try {
      const errJson = (await response.json()) as Partial<ApiEnvelope<unknown>>;
      if (errJson.message) detail = errJson.message;
    } catch {
      // keep default error text
    }
    throw new Error(detail);
  }

  const envelope = (await response.json()) as ApiEnvelope<T>;
  if (envelope.code !== 0) {
    throw new Error(envelope.message || '接口返回异常');
  }
  return envelope.data;
}
