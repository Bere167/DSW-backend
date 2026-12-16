export type MercadoPagoPaymentStatus = 'approved' | 'rejected' | 'cancelled' | 'pending' | 'in_process' | 'refunded' | 'charged_back' | string;

export function getPedidoStatusAfterPayment(status: MercadoPagoPaymentStatus): 'preparando' | 'cancelado' | null {
  if (status === 'approved') return 'preparando';
  if (status === 'rejected' || status === 'cancelled' || status === 'refunded' || status === 'charged_back') return 'cancelado';
  return null;
}

export function shouldRestoreStock(currentStatus: string, paymentStatus: MercadoPagoPaymentStatus): boolean {
  const normalized = currentStatus.trim().toLowerCase();
  return (normalized === 'pendiente' || normalized === 'preparando')
    && (paymentStatus === 'rejected' || paymentStatus === 'cancelled' || paymentStatus === 'refunded' || paymentStatus === 'charged_back');
}
