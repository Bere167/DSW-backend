import { describe, expect, it } from 'vitest';
import { normalizeCartItems } from './cart.js';

describe('cart normalization', () => {
  it('aggregates repeated products', () => {
    expect(normalizeCartItems([
      { id_producto: 2, cantidad: 1 },
      { id_producto: 2, cantidad: 3 },
      { id_producto: 4, cantidad: 2 },
    ])).toEqual([
      { id_producto: 2, cantidad: 4 },
      { id_producto: 4, cantidad: 2 },
    ]);
  });

  it('rejects invalid product ids', () => {
    expect(() => normalizeCartItems([
      { id_producto: 0, cantidad: 1 },
    ])).toThrow('Cada producto debe tener un ID válido');
  });

  it('rejects invalid quantities', () => {
    expect(() => normalizeCartItems([
      { id_producto: 2, cantidad: 0 },
      { id_producto: 2, cantidad: 1.5 },
    ])).toThrow('Cada producto debe tener una cantidad mayor a cero');
  });
});
