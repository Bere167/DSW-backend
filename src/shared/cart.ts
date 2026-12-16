export interface CartItem {
  id_producto: number;
  cantidad: number;
}

export function normalizeCartItems(items: CartItem[]): CartItem[] {
  const quantities = new Map<number, number>();

  for (const item of items) {
    if (!Number.isInteger(item.id_producto) || item.id_producto <= 0) {
      throw new Error('Cada producto debe tener un ID válido');
    }

    if (!Number.isInteger(item.cantidad) || item.cantidad <= 0) {
      throw new Error('Cada producto debe tener una cantidad mayor a cero');
    }

    quantities.set(
      item.id_producto,
      (quantities.get(item.id_producto) ?? 0) + item.cantidad,
    );
  }

  return Array.from(quantities, ([id_producto, cantidad]) => ({
    id_producto,
    cantidad,
  }));
}
