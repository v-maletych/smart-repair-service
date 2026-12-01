import { api } from './client';
import type {
  AuthResponse, Dashboard, Device, DeviceDetail, DeviceType, Estimate, FailureAnalytics, FaultCategory,
  Notification, Operation, Page, Part, RequestDetail, RequestStatus, RequestSummary, Role, User, Attachment,
} from './types';

const data = <T,>(p: Promise<{ data: T }>) => p.then((r) => r.data);

export const authApi = {
  login: (email: string, password: string) => data<AuthResponse>(api.post('/auth/login', { email, password })),
  register: (body: { email: string; password: string; fullName: string; phone?: string }) =>
    data<AuthResponse>(api.post('/auth/register', body)),
  me: () => data<User>(api.get('/users/me')),
  updateMe: (body: { fullName: string; phone?: string }) => data<User>(api.put('/users/me', body)),
  changePassword: (body: { currentPassword: string; newPassword: string }) => api.put('/users/me/password', body),
};

export interface RequestQuery {
  status?: RequestStatus | ''; search?: string; deviceType?: DeviceType | ''; scope?: string;
  page?: number; size?: number; sort?: string; from?: string; to?: string;
}
const clean = (o: object) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null));

export const requestApi = {
  search: (q: RequestQuery) => data<Page<RequestSummary>>(api.get('/requests', { params: clean(q) })),
  get: (id: number) => data<RequestDetail>(api.get(`/requests/${id}`)),
  create: (body: { deviceId: number; problemDescription: string; contactPreference?: string }) =>
    data<RequestDetail>(api.post('/requests', body)),
  action: (id: number, action: string, body?: object) =>
    data<RequestDetail>(api.post(`/requests/${id}/${action}`, body)),
  saveDiagnostic: (id: number, body: { faultCategory: FaultCategory; findings: string; recommendations?: string }) =>
    api.put(`/requests/${id}/diagnostic`, body),
  addOperation: (id: number, body: { name: string; laborCost: number; durationMinutes: number }) =>
    data<Operation>(api.post(`/requests/${id}/operations`, body)),
  deleteOperation: (id: number, opId: number) => api.delete(`/requests/${id}/operations/${opId}`),
  operationDone: (id: number, opId: number) => api.post(`/requests/${id}/operations/${opId}/done`),
  upload: (id: number, file: File, diagnosticId?: number) => {
    const form = new FormData();
    form.append('file', file);
    if (diagnosticId) form.append('diagnosticId', String(diagnosticId));
    return data<Attachment>(api.post(`/requests/${id}/attachments`, form));
  },
};

export const estimateApi = {
  create: (requestId: number, body: { estimatedDays: number; operationIds?: number[];
    parts: { partId: number; quantity: number }[] }) => data<Estimate>(api.post(`/requests/${requestId}/estimates`, body)),
  send: (id: number) => data<Estimate>(api.post(`/estimates/${id}/send`)),
  approve: (id: number) => data<Estimate>(api.post(`/estimates/${id}/approve`)),
  reject: (id: number, comment: string) => data<Estimate>(api.post(`/estimates/${id}/reject`, { comment })),
};

export const deviceApi = {
  list: (clientId?: number) => data<Device[]>(api.get('/devices', { params: clean({ clientId }) })),
  get: (id: number) => data<DeviceDetail>(api.get(`/devices/${id}`)),
  create: (body: { deviceType: DeviceType; brand: string; model: string; serialNumber?: string }) =>
    data<Device>(api.post('/devices', body)),
};

export const partApi = {
  search: (q: { search?: string; active?: boolean; page?: number; size?: number }) =>
    data<Page<Part>>(api.get('/parts', { params: clean(q) })),
  create: (body: Omit<Part, 'id' | 'reservedQuantity' | 'availableQuantity' | 'active' | 'version'>) =>
    data<Part>(api.post('/parts', body)),
  update: (id: number, body: Partial<Part>) => data<Part>(api.put(`/parts/${id}`, body)),
  deactivate: (id: number) => api.delete(`/parts/${id}`),
  activate: (id: number) => data<Part>(api.post(`/parts/${id}/activate`)),
};

export const notificationApi = {
  list: (page = 0) => data<Page<Notification>>(api.get('/notifications', { params: { page, size: 30 } })),
  unreadCount: () => data<{ count: number }>(api.get('/notifications/unread-count')),
  read: (id: number) => api.post(`/notifications/${id}/read`),
  readAll: () => api.post('/notifications/read-all'),
};

export const analyticsApi = {
  failures: (q: { from?: string; to?: string; deviceType?: string }) =>
    data<FailureAnalytics>(api.get('/analytics/failures', { params: clean(q) })),
  dashboard: () => data<Dashboard>(api.get('/analytics/dashboard')),
};

export const adminApi = {
  users: (q: { role?: Role | ''; search?: string; page?: number }) =>
    data<Page<User>>(api.get('/admin/users', { params: clean(q) })),
  createTechnician: (body: { email: string; password: string; fullName: string; phone?: string }) =>
    data<User>(api.post('/admin/technicians', body)),
  setActive: (id: number, active: boolean) => data<User>(api.patch(`/admin/users/${id}/active`, { active })),
};
