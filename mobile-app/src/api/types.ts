export type Role = 'CLIENT' | 'TECHNICIAN' | 'ADMIN';
export type RequestStatus =
  | 'SUBMITTED' | 'ACCEPTED' | 'DIAGNOSING' | 'AWAITING_APPROVAL' | 'APPROVED' | 'REJECTED'
  | 'IN_REPAIR' | 'READY' | 'COMPLETED' | 'CANCELLED' | 'CLOSED_UNREPAIRED';
export type DeviceType = 'PHONE' | 'TABLET' | 'LAPTOP' | 'PC' | 'CONSOLE' | 'OTHER';
export type RequestAction = 'APPROVE' | 'REJECT' | 'CANCEL' | 'UPLOAD_PHOTO' | string;

export interface User { id: number; email: string; fullName: string; phone?: string; role: Role; active: boolean }
export interface AuthResponse { token: string; user: User }
export interface Page<T> { content: T[]; page: number; size: number; totalElements: number; totalPages: number }

export interface Device {
  id: number; clientId: number; clientName: string; deviceType: DeviceType; brand: string; model: string;
  serialNumber?: string; qrToken: string; createdAt: string;
}
export interface DeviceDetail {
  device: Device;
  repairs: { requestId: number; number: string; status: RequestStatus; problemDescription: string; createdAt: string;
    completedAt?: string }[];
}
export interface RequestSummary {
  id: number; number: string; status: RequestStatus; problemDescription: string; deviceName: string;
  technicianName?: string; createdAt: string; updatedAt: string;
}
export interface EstimateItem { id: number; itemType: 'LABOR' | 'PART'; description: string; quantity: number;
  unitPrice: number; lineTotal: number }
export interface Estimate {
  id: number; versionNo: number; status: 'DRAFT' | 'SENT' | 'APPROVED' | 'REJECTED' | 'SUPERSEDED';
  totalAmount: number; laborTotal: number; partsTotal: number; estimatedDays: number; sentAt?: string;
  items: EstimateItem[]; approval?: { decision: 'APPROVED' | 'REJECTED'; comment?: string; decidedAt: string };
}
export interface Attachment { id: number; originalName: string; contentType: string; url: string; diagnosticId?: number }
export interface StatusHistory { id: number; toStatus: RequestStatus; toStatusLabel: string; changedByName: string;
  comment?: string; changedAt: string }
export interface RequestDetail {
  id: number; number: string; status: RequestStatus; statusLabel: string; problemDescription: string;
  device: Device; technicianName?: string; createdAt: string; completedAt?: string;
  diagnostic?: { faultCategory: string; findings: string; recommendations?: string };
  estimates: Estimate[]; attachments: Attachment[]; history: StatusHistory[]; allowedActions: RequestAction[];
}
export interface AppNotification { id: number; type: string; title: string; message?: string; requestId?: number;
  read: boolean; createdAt: string }
export interface ApiError { status: number; message: string; fieldErrors: { field: string; message: string }[] }
