import { describe, expect, it } from 'vitest';
import {
  canTransitionOrderStatus,
  isOrderStatus,
} from './orderStatus.js';

describe('order status validation', () => {
  it('accepts only the supported statuses', () => {
    expect(isOrderStatus('pendiente')).toBe(true);
    expect(isOrderStatus('PREPARANDO')).toBe(true);
    expect(isOrderStatus('cancelado')).toBe(true);
    expect(isOrderStatus('desconocido')).toBe(false);
  });

  it('allows preparing and cancellation from pending', () => {
    expect(canTransitionOrderStatus('pendiente', 'preparando')).toBe(true);
    expect(canTransitionOrderStatus('pendiente', 'cancelado')).toBe(true);
  });

  it('allows delivery and cancellation from preparing', () => {
    expect(canTransitionOrderStatus('preparando', 'entregado')).toBe(true);
    expect(canTransitionOrderStatus('preparando', 'cancelado')).toBe(true);
  });

  it('blocks transitions after delivery or cancellation', () => {
    expect(canTransitionOrderStatus('entregado', 'pendiente')).toBe(false);
    expect(canTransitionOrderStatus('cancelado', 'preparando')).toBe(false);
  });

  it('blocks backward transitions', () => {
    expect(canTransitionOrderStatus('preparando', 'pendiente')).toBe(false);
    expect(canTransitionOrderStatus('entregado', 'preparando')).toBe(false);
  });
});
