import { describe, expect, it } from 'vitest';
import { getPedidoStatusAfterPayment, shouldRestoreStock } from './paymentStatus.js';

describe('payment status mapping', () => {
  it('moves approved payments to preparing', () => {
    expect(getPedidoStatusAfterPayment('approved')).toBe('preparando');
  });

  it('cancels rejected, cancelled, refunded and charged-back payments', () => {
    expect(getPedidoStatusAfterPayment('rejected')).toBe('cancelado');
    expect(getPedidoStatusAfterPayment('cancelled')).toBe('cancelado');
    expect(getPedidoStatusAfterPayment('refunded')).toBe('cancelado');
    expect(getPedidoStatusAfterPayment('charged_back')).toBe('cancelado');
  });

  it('ignores pending and in-process payments', () => {
    expect(getPedidoStatusAfterPayment('pending')).toBeNull();
    expect(getPedidoStatusAfterPayment('in_process')).toBeNull();
  });

  it('restores stock once while pending or preparing', () => {
    expect(shouldRestoreStock('pendiente', 'rejected')).toBe(true);
    expect(shouldRestoreStock('preparando', 'cancelled')).toBe(true);
  });

  it('does not restore stock after cancellation or delivery', () => {
    expect(shouldRestoreStock('cancelado', 'rejected')).toBe(false);
    expect(shouldRestoreStock('entregado', 'cancelled')).toBe(false);
  });
});
