import { create, isAxiosError } from 'axios';
import { tokenStore } from './tokenStore';
import type { ApiError } from './types';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080/api').replace(/\/$/, '');

export const api = create({ baseURL: API_URL, timeout: 15000 });

let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use((r) => r, (error) => {
  if (error.response?.status === 401 && !String(error.config?.url).startsWith('/auth/')) onUnauthorized?.();
  return Promise.reject(error);
});

export function errorMessage(e: unknown): string {
  if (isAxiosError(e)) {
    if (!e.response) return `Немає зв’язку з сервером (${API_URL}). Перевірте Wi-Fi та що телефон і комп’ютер в одній мережі.`;
    const body = e.response.data as Partial<ApiError> | undefined;
    if (body?.fieldErrors?.length) return body.fieldErrors.map((f) => `${f.field}: ${f.message}`).join('\n');
    return body?.message ?? `Помилка ${e.response.status}`;
  }
  return e instanceof Error ? e.message : 'Невідома помилка';
}
