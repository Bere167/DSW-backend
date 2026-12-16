import { LockMode } from '@mikro-orm/core';
import { Repository } from '../shared/repository.js';
import { getEntityManager } from '../shared/db/orm.js';
import { ProductosPedido } from '../models/prod_ped.model.js';
import { Producto } from '../models/producto.model.js';
import { Pedido } from '../models/pedido.model.js';

export class ProductosPedidoRepository implements Repository<ProductosPedido> {
  public async findAll(): Promise<any[] | undefined> {
    const rows = await getEntityManager().find(ProductosPedido, {}, {
      populate: ['producto', 'pedido'],
      orderBy: { pedido: { id_pedido: 'DESC' }, producto: { idproducto: 'ASC' } },
    });

    return rows.map(linea => ({
      id: linea.id,
      id_pedido: linea.id_pedido,
      id_producto: linea.id_producto,
      cantidad: linea.cantidad,
      precio_unitario: linea.precio_unitario,
      precio_parcial: linea.precio_parcial,
      nombre_prod: linea.producto?.nombre_prod,
      fecha_pedido: linea.pedido?.fecha_pedido,
      estado_pedido: linea.pedido?.estado_pedido,
    }));
  }

  public async findOne(item: { id: string }): Promise<ProductosPedido | undefined> {
    return (await getEntityManager().findOne(ProductosPedido, { id: Number(item.id) }, {
      populate: ['producto', 'pedido'],
    })) ?? undefined;
  }

  public async add(item: {
    cantidad: number;
    precio_unitario: number;
    precio_parcial: number;
    id_producto: number;
    id_pedido: number;
  }): Promise<ProductosPedido | undefined> {
    const em = getEntityManager();
    const linea = em.create(ProductosPedido, {
      pedido: em.getReference(Pedido, item.id_pedido),
      producto: em.getReference(Producto, item.id_producto),
      cantidad: item.cantidad,
      precio_unitario: item.precio_unitario,
      precio_parcial: item.precio_parcial,
    });
    await em.persistAndFlush(linea);
    return (await em.findOne(ProductosPedido, { id: linea.id }, {
      populate: ['producto', 'pedido'],
    })) ?? undefined;
  }

  public async update(id: string, item: Partial<ProductosPedido>): Promise<ProductosPedido | undefined> {
    const em = getEntityManager();
    const linea = await em.findOne(ProductosPedido, { id: Number(id) });
    if (!linea) throw new Error('Producto en pedido no encontrado');

    if (item.cantidad !== undefined) {
      linea.cantidad = item.cantidad;
      linea.precio_parcial = item.cantidad * Number(linea.precio_unitario);
    }
    await em.flush();
    return (await em.findOne(ProductosPedido, { id: Number(id) }, {
      populate: ['producto', 'pedido'],
    })) ?? undefined;
  }

  public async delete(item: { id: string }): Promise<ProductosPedido | undefined> {
    const em = getEntityManager();
    const linea = await em.findOne(ProductosPedido, { id: Number(item.id) }, {
      populate: ['producto', 'pedido'],
    });
    if (!linea) return undefined;
    await em.removeAndFlush(linea);
    return linea;
  }

  public async findByPedido(idPedido: number): Promise<any> {
    const rows = await getEntityManager().find(ProductosPedido, {
      pedido: { id_pedido: idPedido },
    }, {
      populate: ['producto'],
      orderBy: { producto: { idproducto: 'ASC' } },
    });

    if (rows.length === 0) {
      return {
        id_pedido: idPedido,
        productos: [],
        total_productos: 0,
        cantidad_total: 0,
        total_pedido: 0,
      };
    }

    const totalPedido = rows.reduce((sum, linea) => sum + Number(linea.precio_parcial || 0), 0);
    const cantidadTotal = rows.reduce((sum, linea) => sum + Number(linea.cantidad || 0), 0);
    return {
      id_pedido: idPedido,
      total_productos: rows.length,
      cantidad_total: cantidadTotal,
      total_pedido: Number(totalPedido.toFixed(2)),
      productos: rows.map(linea => ({
        id_producto: linea.id_producto,
        nombre_prod: linea.producto?.nombre_prod ?? '',
        cantidad: linea.cantidad,
        precio_unitario: linea.precio_unitario,
        precio_parcial: linea.precio_parcial,
        precio_actual: linea.producto?.precio ?? null,
      })),
    };
  }

  public async findByPedidoYProducto(idPedido: number, idProducto: number): Promise<ProductosPedido | undefined> {
    return (await getEntityManager().findOne(ProductosPedido, {
      pedido: { id_pedido: idPedido },
      producto: { idproducto: idProducto },
    }, { populate: ['producto'] })) ?? undefined;
  }

  public async updateByPedidoYProducto(
    idPedido: number,
    idProducto: number,
    item: Partial<ProductosPedido>,
  ): Promise<ProductosPedido | undefined> {
    const em = getEntityManager();
    const linea = await em.findOne(ProductosPedido, {
      pedido: { id_pedido: idPedido },
      producto: { idproducto: idProducto },
    });
    if (!linea) throw new Error('Producto en pedido no encontrado');

    if (item.cantidad !== undefined) {
      linea.cantidad = item.cantidad;
      linea.precio_parcial = item.cantidad * Number(linea.precio_unitario);
    }
    await em.flush();
    return (await em.findOne(ProductosPedido, {
      pedido: { id_pedido: idPedido },
      producto: { idproducto: idProducto },
    }, { populate: ['producto'] })) ?? undefined;
  }

  public async addToPedidoTransaction(
    idPedido: number,
    idProducto: number,
    cantidad: number,
  ): Promise<{ registro: ProductosPedido; total: number }> {
    const em = getEntityManager();
    return em.transactional(async tx => {
      const pedido = await tx.findOne(Pedido, { id_pedido: idPedido }, {
        lockMode: LockMode.PESSIMISTIC_WRITE,
      });
      if (!pedido) throw new Error('Pedido no encontrado');
      if (pedido.estado_pedido !== 'pendiente') {
        throw new Error('Solo se pueden modificar pedidos pendientes');
      }

      const producto = await tx.findOne(Producto, { idproducto: idProducto }, {
        lockMode: LockMode.PESSIMISTIC_WRITE,
      });
      if (!producto) throw new Error('Producto no encontrado');
      if ((producto.cant_stock ?? 0) < cantidad) throw new Error('Stock insuficiente');

      let registro = await tx.findOne(ProductosPedido, {
        pedido: { id_pedido: idPedido },
        producto: { idproducto: idProducto },
      }, { lockMode: LockMode.PESSIMISTIC_WRITE });
      if (registro) {
        registro.cantidad += cantidad;
        registro.precio_unitario = Number(producto.precio);
        registro.precio_parcial = registro.cantidad * Number(producto.precio);
      } else {
        registro = tx.create(ProductosPedido, {
          pedido,
          producto,
          cantidad,
          precio_unitario: Number(producto.precio),
          precio_parcial: cantidad * Number(producto.precio),
        });
        tx.persist(registro);
      }

      producto.cant_stock = (producto.cant_stock ?? 0) - cantidad;
      await tx.flush();
      const total = await this.recalculateTotal(tx, pedido);
      return { registro, total };
    });
  }

  public async updateQuantityTransaction(
    idPedido: number,
    idProducto: number,
    cantidad: number,
  ): Promise<{ registro: ProductosPedido; total: number }> {
    const em = getEntityManager();
    return em.transactional(async tx => {
      const pedido = await tx.findOne(Pedido, { id_pedido: idPedido }, {
        lockMode: LockMode.PESSIMISTIC_WRITE,
      });
      if (!pedido) throw new Error('Pedido no encontrado');
      if (pedido.estado_pedido !== 'pendiente') {
        throw new Error('Solo se pueden modificar pedidos pendientes');
      }

      const registro = await tx.findOne(ProductosPedido, {
        pedido: { id_pedido: idPedido },
        producto: { idproducto: idProducto },
      }, { lockMode: LockMode.PESSIMISTIC_WRITE });
      if (!registro) throw new Error('Producto en pedido no encontrado');

      const producto = await tx.findOne(Producto, { idproducto: idProducto }, {
        lockMode: LockMode.PESSIMISTIC_WRITE,
      });
      if (!producto) throw new Error('Producto no encontrado');

      const diferencia = cantidad - registro.cantidad;
      if (diferencia > 0 && (producto.cant_stock ?? 0) < diferencia) {
        throw new Error('Stock insuficiente');
      }
      registro.cantidad = cantidad;
      registro.precio_unitario = Number(producto.precio);
      registro.precio_parcial = cantidad * Number(producto.precio);
      producto.cant_stock = (producto.cant_stock ?? 0) - diferencia;

      await tx.flush();
      const total = await this.recalculateTotal(tx, pedido);
      return { registro, total };
    });
  }

  public async removeFromPedidoTransaction(
    idPedido: number,
    idProducto: number,
  ): Promise<{ registro: ProductosPedido; total: number }> {
    const em = getEntityManager();
    return em.transactional(async tx => {
      const pedido = await tx.findOne(Pedido, { id_pedido: idPedido }, {
        lockMode: LockMode.PESSIMISTIC_WRITE,
      });
      if (!pedido) throw new Error('Pedido no encontrado');
      if (pedido.estado_pedido !== 'pendiente') {
        throw new Error('Solo se pueden modificar pedidos pendientes');
      }

      const registro = await tx.findOne(ProductosPedido, {
        pedido: { id_pedido: idPedido },
        producto: { idproducto: idProducto },
      }, { lockMode: LockMode.PESSIMISTIC_WRITE });
      if (!registro) throw new Error('Producto en pedido no encontrado');

      const producto = await tx.findOne(Producto, { idproducto: idProducto }, {
        lockMode: LockMode.PESSIMISTIC_WRITE,
      });
      if (!producto) throw new Error('Producto no encontrado');

      producto.cant_stock = (producto.cant_stock ?? 0) + registro.cantidad;
      tx.remove(registro);
      await tx.flush();
      const total = await this.recalculateTotal(tx, pedido);
      return { registro, total };
    });
  }

  public async deleteByPedidoYProducto(idPedido: number, idProducto: number): Promise<ProductosPedido | undefined> {
    const em = getEntityManager();
    const registro = await em.findOne(ProductosPedido, {
      pedido: { id_pedido: idPedido },
      producto: { idproducto: idProducto },
    }, { populate: ['producto'] });
    if (!registro) return undefined;
    await em.removeAndFlush(registro);
    return registro;
  }

  private async recalculateTotal(
    em: ReturnType<typeof getEntityManager>,
    pedido: Pedido,
  ): Promise<number> {
    const rows = await em.find(ProductosPedido, { pedido: { id_pedido: pedido.id_pedido } });
    const total = Number(rows.reduce((sum, row) => sum + Number(row.precio_parcial), 0).toFixed(2));
    pedido.total_pedido = total;
    await em.flush();
    return total;
  }
}
