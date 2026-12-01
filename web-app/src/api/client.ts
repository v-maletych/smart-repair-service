import axios, { AxiosError } from 'axios';
import type { ApiError } from './types';

const TOKEN_KEY = 'srs_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL ?? '/api' });

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error: AxiosError) => {
    if (error.response?.status === 401 && !error.config?.url?.startsWith('/auth/')) {
      tokenStore.clear();
      if (window.location.pathname !== '/login') window.location.assign('/login');
    }
    return Promise.reject(error);
  },
);

/** Human-readable message from a backend error (uniform ApiError body) or network failure. */
export function errorMessage(e: unknown): string {
  if (axios.isAxiosError(e)) {
    if (!e.response) return 'Немає зв’язку з сервером. Перевірте мережу та спробуйте ще раз.';
    const body = e.response.data as Partial<ApiError> | undefined;
    if (body?.fieldErrors?.length) {
      return body.fieldErrors.map((f) => `${f.field}: ${f.message}`).join('; ');
    }
    if (body?.message) return body.message;
    return `Помилка ${e.response.status}`;
  }
  return e instanceof Error ? e.message : 'Невідома помилка';
}

export function fieldErrors(e: unknown): Record<string, string> {
  if (axios.isAxiosError(e)) {
    const body = e.response?.data as Partial<ApiError> | undefined;
    return Object.fromEntries((body?.fieldErrors ?? []).map((f) => [f.field, f.message]));
  }
  return {};
}
