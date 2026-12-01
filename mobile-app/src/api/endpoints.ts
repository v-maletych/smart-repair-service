import { Platform } from 'react-native';
import { api, API_URL } from './client';
import { tokenStore } from './tokenStore';
import type { AppNotification, AuthResponse, Device, DeviceDetail, DeviceType, Page, RequestDetail, RequestStatus,
  RequestSummary, User } from './types';

const data = <T,>(p: Promise<{ data: T }>) => p.then((r) => r.data);

export const authApi = {
  login: (email: string, password: string) => data<AuthResponse>(api.post('/auth/login', { email, password })),
  register: (b: { email: string; password: string; fullName: string; phone?: string }) =>
    data<AuthResponse>(api.post('/auth/register', b)),
  me: () => data<User>(api.get('/users/me')),
  updateMe: (b: { fullName: string; phone?: string }) => data<User>(api.put('/users/me', b)),
};

export const requestApi = {
  mine: (status?: RequestStatus | 'ACTIVE') =>
    data<Page<RequestSummary>>(api.get('/requests', { params: { size: 100, sort: 'updatedAt,desc',
      ...(status && status !== 'ACTIVE' ? { status } : {}) } })),
  get: (id: number) => data<RequestDetail>(api.get(`/requests/${id}`)),
  create: (b: { deviceId: number; problemDescription: string; contactPreference: string }) =>
    data<RequestDetail>(api.post('/requests', b)),
  cancel: (id: number, comment?: string) => data<RequestDetail>(api.post(`/requests/${id}/cancel`, { comment })),
  /** Multipart upload via fetch (more reliable than axios for React Native FormData). */
  async upload(id: number, photo: { uri: string; name: string; type: string }) {
    const form = new FormData();
    if (Platform.OS === 'web') {
      const blob = await (await fetch(photo.uri)).blob();
      form.append('file', blob, photo.name);
    } else {
      form.append('file', photo as unknown as Blob);
    }
    const res = await fetch(`${API_URL}/requests/${id}/attachments`, {
      method: 'POST', body: form, headers: { Authorization: `Bearer ${tokenStore.get()}` },
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.message ?? `Помилка завантаження (${res.status})`);
    }
  },
};

export const estimateApi = {
  approve: (id: number) => api.post(`/estimates/${id}/approve`),
  reject: (id: number, comment: string) => api.post(`/estimates/${id}/reject`, { comment }),
};

export const deviceApi = {
  list: () => data<Device[]>(api.get('/devices')),
  get: (id: number) => data<DeviceDetail>(api.get(`/devices/${id}`)),
  byQr: (token: string) => data<DeviceDetail>(api.get(`/devices/qr/${token}`)),
  create: (b: { deviceType: DeviceType; brand: string; model: string; serialNumber?: string }) =>
    data<Device>(api.post('/devices', b)),
};

export const notificationApi = {
  list: (unreadOnly = false) =>
    data<Page<AppNotification>>(api.get('/notifications', { params: { unreadOnly, size: 50 } })),
  unreadCount: () => data<{ count: number }>(api.get('/notifications/unread-count')),
  read: (id: number) => api.post(`/notifications/${id}/read`),
  readAll: () => api.post('/notifications/read-all'),
};
