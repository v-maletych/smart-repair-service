import type { RequestStatus } from '@/api/types';

export const colors = {
  primary: '#1565c0', bg: '#f4f6fa', card: '#ffffff', text: '#1c2430', muted: '#6b7480', border: '#e3e7ee',
  danger: '#d32f2f', success: '#2e7d32', warning: '#ed6c02',
};

/** Same labels and colors as the web client (NFR-18). */
export const STATUS_LABEL: Record<RequestStatus, string> = {
  SUBMITTED: 'Нова', ACCEPTED: 'Прийнята', DIAGNOSING: 'Діагностика', AWAITING_APPROVAL: 'Очікує погодження',
  APPROVED: 'Погоджено', REJECTED: 'Кошторис відхилено', IN_REPAIR: 'Ремонт', READY: 'Готово до видачі',
  COMPLETED: 'Видано', CANCELLED: 'Скасовано', CLOSED_UNREPAIRED: 'Закрито без ремонту',
};
export const STATUS_COLOR: Record<RequestStatus, string> = {
  SUBMITTED: '#1976d2', ACCEPTED: '#0288d1', DIAGNOSING: '#7b1fa2', AWAITING_APPROVAL: '#ed6c02',
  APPROVED: '#2e7d32', REJECTED: '#d32f2f', IN_REPAIR: '#5d4037', READY: '#00897b', COMPLETED: '#455a64',
  CANCELLED: '#9e9e9e', CLOSED_UNREPAIRED: '#757575',
};
export const FINAL_STATUSES: RequestStatus[] = ['COMPLETED', 'CANCELLED', 'CLOSED_UNREPAIRED'];

export const DEVICE_TYPE_LABEL = {
  PHONE: 'Смартфон', TABLET: 'Планшет', LAPTOP: 'Ноутбук', PC: 'Комп’ютер', CONSOLE: 'Консоль', OTHER: 'Інше',
} as const;

export const FAULT_LABEL: Record<string, string> = {
  SCREEN: 'Екран', BATTERY: 'Акумулятор', POWER: 'Живлення / роз’єм', MOTHERBOARD: 'Материнська плата',
  WATER_DAMAGE: 'Потрапляння рідини', SOFTWARE: 'Програмне забезпечення', CAMERA: 'Камера', AUDIO: 'Звук',
  KEYBOARD: 'Клавіатура', CONNECTIVITY: 'Зв’язок / Wi-Fi', OTHER: 'Інше',
};

export const money = (v?: number | null) =>
  v == null ? '—' : `${Number(v).toLocaleString('uk-UA', { maximumFractionDigits: 2 })} ₴`;

export const dateTime = (iso?: string) => {
  if (!iso) return '—';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
