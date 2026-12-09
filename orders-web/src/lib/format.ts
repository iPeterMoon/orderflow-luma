import type { OrderStatus } from './api';

const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2 });

export function formatTotal(total: number): string {
  return money.format(total);
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  CREATED: 'Creada',
  CONFIRMED: 'Confirmada',
  CANCELLED: 'Cancelada',
};

export const STATUSES: OrderStatus[] = ['CREATED', 'CONFIRMED', 'CANCELLED'];

export function isOrderStatus(value: string | null): value is OrderStatus {
  return value === 'CREATED' || value === 'CONFIRMED' || value === 'CANCELLED';
}

/** Traducción de los mensajes 400 que devuelve el backend. */
const SERVER_MESSAGES: Record<string, string> = {
  'customerId required': 'El cliente es obligatorio.',
  'total must be positive': 'El total debe ser mayor que 0.',
};

export function translateServerMessage(body: string): string | null {
  return SERVER_MESSAGES[body] ?? null;
}
