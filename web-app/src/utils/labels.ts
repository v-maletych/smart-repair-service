import type { DeviceType, EstimateStatus, FaultCategory, RequestStatus, Role } from '../api/types';

export const STATUS_LABEL: Record<RequestStatus, string> = {
  SUBMITTED: 'Нова', ACCEPTED: 'Прийнята', DIAGNOSING: 'Діагностика', AWAITING_APPROVAL: 'Очікує погодження',
  APPROVED: 'Погоджено', REJECTED: 'Кошторис відхилено', IN_REPAIR: 'Ремонт', READY: 'Готово до видачі',
  COMPLETED: 'Видано', CANCELLED: 'Скасовано', CLOSED_UNREPAIRED: 'Закрито без ремонту',
};

/** Same colors are used in the mobile app (NFR-18). */
export const STATUS_COLOR: Record<RequestStatus, string> = {
  SUBMITTED: '#1976d2', ACCEPTED: '#0288d1', DIAGNOSING: '#7b1fa2', AWAITING_APPROVAL: '#ed6c02',
  APPROVED: '#2e7d32', REJECTED: '#d32f2f', IN_REPAIR: '#5d4037', READY: '#00897b', COMPLETED: '#455a64',
  CANCELLED: '#9e9e9e', CLOSED_UNREPAIRED: '#757575',
};

export const DEVICE_TYPE_LABEL: Record<DeviceType, string> = {
  PHONE: 'Смартфон', TABLET: 'Планшет', LAPTOP: 'Ноутбук', PC: 'Комп’ютер', CONSOLE: 'Консоль', OTHER: 'Інше',
};

export const FAULT_LABEL: Record<FaultCategory, string> = {
  SCREEN: 'Екран', BATTERY: 'Акумулятор', POWER: 'Живлення / роз’єм', MOTHERBOARD: 'Материнська плата',
  WATER_DAMAGE: 'Потрапляння рідини', SOFTWARE: 'Програмне забезпечення', CAMERA: 'Камера', AUDIO: 'Звук',
  KEYBOARD: 'Клавіатура', CONNECTIVITY: 'Зв’язок / Wi-Fi', OTHER: 'Інше',
};

export const ESTIMATE_STATUS_LABEL: Record<EstimateStatus, string> = {
  DRAFT: 'Чернетка', SENT: 'Надіслано клієнту', APPROVED: 'Погоджено', REJECTED: 'Відхилено', SUPERSEDED: 'Замінено',
};

export const ROLE_LABEL: Record<Role, string> = { CLIENT: 'Клієнт', TECHNICIAN: 'Майстер', ADMIN: 'Адміністратор' };

export const money = (v?: number | null) =>
  v == null ? '—' : `${Number(v).toLocaleString('uk-UA', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ₴`;

export const dateTime = (iso?: string) => (iso ? new Date(iso).toLocaleString('uk-UA', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
}) : '—');

export const date = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('uk-UA') : '—');
