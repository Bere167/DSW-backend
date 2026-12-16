import { LockMode } from '@mikro-orm/core';
import { Repository } from '../shared/repository.js';
import { getEntityManager } from '../shared/db/orm.js';
import { Pedido } from '../models/pedido.model.js';
import { Usuario } from '../models/usuario.model.js';
import { ProductosPedido } from '../models/prod_ped.model.js';
import { Producto } from '../models/producto.model.js';
import { normalizeCartItems } from '../shared/cart.js';
import { isOrderStatus } from '../shared/orderStatus.js';

const pedidoPopulate = ['usuario', 'productosPedido.producto'] as const;

export class PedidoRepository implements Repository<Pedido> {
  public async findAll(page = 1, limit = 10): Promise<Pedido[]> {
    const em = getEntityManager();
    return em.find(Pedido, {}, {
      populate: pedidoPopulate,
      orderBy: { fecha_pedido: 'DESC' },
      limit,
      offset: (page - 1) * limit,
    });
  }

  public async count(): Promise<number> {
    return getEntityManager().count(Pedido, {});
  }

  public async findOne(item: { id: string }): Promise<Pedido | undefined> {
    return (await getEntityManager().findOne(Pedido, { id_pedido: Number(item.id) }, {
      populate: pedidoPopulate,
    })) ?? undefined;
  }

  public async findByFecha(fecha: string): Promise<Pedido[]> {
    const em = getEntityManager();
    const start = new Date(`${fecha}T00:00:00`);
    const end = new Date(`${fecha}T23:59:59.999`);
    return em.find(Pedido, {
      fecha_pedido: { $gte: start, $lte: end },
    }, { populate: pedidoPopulate });
  }

  public async findByEmail(email: string): Promise<Pedido[]> {
    return getEntityManager().find(Pedido, {
      usuario: { email_usuario: { $like: `%${email}%` } },
    }, {
      populate: pedidoPopulate,
      orderBy: { fecha_pedido: 'DESC' },
    });
  }

  public async findByUsuario(idUsuario: number): Promise<Pedido[]> {
    return getEntityManager().find(Pedido, { usuario: { id_usuario: idUsuario } }, {
      populate: pedidoPopulate,
      orderBy: { fecha_pedido: 'DESC' },
    });
  }

  public async add(input: {
    id_usuario: number;
    productos: { id_producto: number; cantidad: number }[];
    estado_pedido?: string;
  }): Promise<Pedido> {
    return this.crearPedido(input.id_usuario, input.productos, input.estado_pedido);
  }

  public async update(id: string, item: Pedido): Promise<Pedido | undefined> {
    if (!isOrderStatus(item.estado_pedido)) {
      throw new Error('Estado de pedido inválido');
    }

    const em = getEntityManager();
    const pedido = await em.findOne(Pedido, { id_pedido: Number(id) });
    if (!pedido) return undefined;

    pedido.estado_pedido = item.estado_pedido;
    await em.flush();

    return (await em.findOne(Pedido, { id_pedido: Number(id) }, {
      populate: pedidoPopulate,
    })) ?? undefined;
  }

  public async crearDesdeCarrito(
    idUsuario: number,
    items: { id_producto: number; cantidad: number }[],
  ): Promise<Pedido> {
    return this.crearPedido(idUsuario, items, 'pendiente');
  }

  private async crearPedido(
    idUsuario: number,
    items: { id_producto: number; cantidad: number }[],
    estado?: string,
  ): Promise<Pedido> {
    const em = getEntityManager();
    return em.transactional(async tx => {
      const usuario = await tx.findOne(Usuario, { id_usuario: idUsuario });
      if (!usuario) throw new Error('Usuario no encontrado');

      const productosValidados: { producto: Producto; cantidad: number }[] = [];
      let total = 0;
      for (const item of normalizeCartItems(items)) {
        const producto = await tx.findOne(Producto, { idproducto: item.id_producto }, {
          lockMode: LockMode.PESSIMISTIC_WRITE,
        });
        if (!producto || !producto.activo) {
          throw new Error(`Producto no disponible (ID: ${item.id_producto})`);
        }
        if (producto.cant_stock == null || producto.cant_stock < item.cantidad) {
          throw new Error(`Stock insuficiente para ${producto.nombre_prod}`);
        }

        total += Number(producto.precio) * item.cantidad;
        productosValidados.push({ producto, cantidad: item.cantidad });
      }

      const pedido = tx.create(Pedido, {
        usuario,
        estado_pedido: estado ?? 'pendiente',
        fecha_pedido: new Date(),
        total_pedido: total,
      });
      tx.persist(pedido);

      for (const { producto, cantidad } of productosValidados) {
        tx.persist(tx.create(ProductosPedido, {
          pedido,
          producto,
          cantidad,
          precio_unitario: Number(producto.precio),
          precio_parcial: Number(producto.precio) * cantidad,
        }));
        producto.cant_stock = (producto.cant_stock ?? 0) - cantidad;
      }

      await tx.flush();
      return tx.findOneOrFail(Pedido, { id_pedido: pedido.id_pedido }, {
        populate: pedidoPopulate,
      });
    });
  }

  public async delete(item: { id: string }): Promise<Pedido | undefined> {
    const em = getEntityManager();
    return em.transactional(async tx => {
      const pedido = await tx.findOne(Pedido, { id_pedido: Number(item.id) }, {
        populate: ['productosPedido.producto'],
        lockMode: LockMode.PESSIMISTIC_WRITE,
      });
      if (!pedido) return undefined;

      if (pedido.estado_pedido.toLowerCase() !== 'entregado') {
        for (const linea of pedido.productosPedido.getItems()) {
          const producto = linea.producto;
          producto.cant_stock = (producto.cant_stock ?? 0) + linea.cantidad;
        }
      }

      await tx.nativeDelete(ProductosPedido, { pedido: { id_pedido: pedido.id_pedido } });
      tx.remove(pedido);
      return pedido;
    });
  }
}
