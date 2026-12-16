export const ORDER_STATUSES = ['pendiente', 'preparando', 'entregado', 'cancelado'] as const;

export type OrderStatus = typeof ORDER_STATUSES[number];

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && ORDER_STATUSES.includes(value.trim().toLowerCase() as OrderStatus);
}

export function canTransitionOrderStatus(current: string, next: OrderStatus): boolean {
  const normalizedCurrent = current.trim().toLowerCase();

  if (normalizedCurrent === 'cancelado' || normalizedCurrent === 'entregado') {
    return false;
  }

  if (normalizedCurrent === 'pendiente') {
    return next === 'preparando' || next === 'cancelado';
  }

  if (normalizedCurrent === 'preparando') {
    return next === 'entregado' || next === 'cancelado';
  }

  return false;
}
