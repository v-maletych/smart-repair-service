export type Role = 'CLIENT' | 'TECHNICIAN' | 'ADMIN';
export type RequestStatus =
  | 'SUBMITTED' | 'ACCEPTED' | 'DIAGNOSING' | 'AWAITING_APPROVAL' | 'APPROVED' | 'REJECTED'
  | 'IN_REPAIR' | 'READY' | 'COMPLETED' | 'CANCELLED' | 'CLOSED_UNREPAIRED';
export type DeviceType = 'PHONE' | 'TABLET' | 'LAPTOP' | 'PC' | 'CONSOLE' | 'OTHER';
export type FaultCategory =
  | 'SCREEN' | 'BATTERY' | 'POWER' | 'MOTHERBOARD' | 'WATER_DAMAGE' | 'SOFTWARE'
  | 'CAMERA' | 'AUDIO' | 'KEYBOARD' | 'CONNECTIVITY' | 'OTHER';
export type RequestAction =
  | 'ACCEPT' | 'START_DIAGNOSTICS' | 'EDIT_DIAGNOSTIC' | 'EDIT_OPERATIONS' | 'CREATE_ESTIMATE' | 'SEND_ESTIMATE'
  | 'APPROVE' | 'REJECT' | 'CANCEL' | 'START_REPAIR' | 'MARK_OPERATION_DONE' | 'READY' | 'COMPLETE'
  | 'CLOSE_UNREPAIRED' | 'UPLOAD_PHOTO';
export type EstimateStatus = 'DRAFT' | 'SENT' | 'APPROVED' | 'REJECTED' | 'SUPERSEDED';

export interface User {
  id: number; email: string; fullName: string; phone?: string; role: Role; active: boolean; createdAt: string;
}
export interface AuthResponse { token: string; user: User }
export interface Page<T> { content: T[]; page: number; size: number; totalElements: number; totalPages: number }

export interface Device {
  id: number; clientId: number; clientName: string; deviceType: DeviceType; brand: string; model: string;
  serialNumber?: string; qrToken: string; createdAt: string;
}
export interface DeviceHistoryItem {
  requestId: number; number: string; status: RequestStatus; problemDescription: string; createdAt: string;
  completedAt?: string;
}
export interface DeviceDetail { device: Device; repairs: DeviceHistoryItem[] }

export interface RequestSummary {
  id: number; number: string; status: RequestStatus; statusLabel: string; problemDescription: string;
  deviceId: number; deviceType: DeviceType; deviceName: string; clientId: number; clientName: string;
  technicianId?: number; technicianName?: string; createdAt: string; updatedAt: string;
}
export interface Diagnostic {
  id: number; faultCategory: FaultCategory; findings: string; recommendations?: string; technicianName: string;
  createdAt: string; updatedAt: string;
}
export interface Operation {
  id: number; name: string; laborCost: number; durationMinutes: number; status: 'PLANNED' | 'DONE'; doneAt?: string;
}
export interface EstimateItem {
  id: number; itemType: 'LABOR' | 'PART'; operationId?: number; partId?: number; description: string;
  quantity: number; unitPrice: number; lineTotal: number;
}
export interface Approval {
  id: number; decision: 'APPROVED' | 'REJECTED'; comment?: string; approvedAmount?: number; clientName: string;
  decidedAt: string;
}
export interface Estimate {
  id: number; versionNo: number; status: EstimateStatus; laborTotal: number; partsTotal: number; totalAmount: number;
  estimatedDays: number; createdByName: string; createdAt: string; sentAt?: string; items: EstimateItem[];
  approval?: Approval;
}
export interface Attachment {
  id: number; originalName: string; contentType: string; sizeBytes: number; diagnosticId?: number;
  uploadedByName: string; url: string; createdAt: string;
}
export interface StatusHistory {
  id: number; fromStatus?: RequestStatus; toStatus: RequestStatus; toStatusLabel: string; changedByName: string;
  changedByRole: Role; comment?: string; changedAt: string;
}
export interface RequestDetail {
  id: number; number: string; status: RequestStatus; statusLabel: string; problemDescription: string;
  contactPreference?: 'PHONE' | 'EMAIL' | 'APP'; device: Device; clientId: number; clientName: string;
  clientPhone?: string; clientEmail: string; technicianId?: number; technicianName?: string; createdAt: string;
  updatedAt: string; completedAt?: string; version: number; diagnostic?: Diagnostic; operations: Operation[];
  estimates: Estimate[]; attachments: Attachment[]; history: StatusHistory[]; allowedActions: RequestAction[];
}
export interface Part {
  id: number; sku: string; name: string; compatibleWith?: string; unitPrice: number; stockQuantity: number;
  reservedQuantity: number; availableQuantity: number; active: boolean; version: number;
}
export interface Notification {
  id: number; type: string; title: string; message?: string; requestId?: number; requestNumber?: string;
  read: boolean; createdAt: string;
}
export interface CountItem { key: string; count: number }
export interface FailureAnalytics {
  totalDiagnosed: number; completedRepairs: number; byCategory: CountItem[]; byBrand: CountItem[];
  byDeviceType: CountItem[]; categoryByMonth: CountItem[]; avgRepairHours?: number; approvalRate?: number;
  avgApprovedAmount?: number; topParts: { sku: string; name: string; quantity: number }[];
}
export interface Dashboard {
  byStatus: Record<string, number>; awaitingApproval: number; activeRequests: number; completedLast30Days: number;
  newToday: number;
}
export interface ApiError {
  status: number; error: string; message: string; path: string; fieldErrors: { field: string; message: string }[];
}
