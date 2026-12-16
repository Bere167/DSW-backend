import { Repository } from '../shared/repository.js';
import { getEntityManager } from '../shared/db/orm.js';
import { TipoProducto } from '../models/tipoproducto.model.js';
import { Producto } from '../models/producto.model.js';
import { ProductosPedido } from '../models/prod_ped.model.js';

export class ProductoRepository implements Repository<Producto> {
  public async findAll(page = 1, limit = 10): Promise<Producto[]> {
    return getEntityManager().find(Producto, { activo: true }, {
      orderBy: { nombre_prod: 'ASC' },
      limit,
      offset: (page - 1) * limit,
    });
  }

  public async count(): Promise<number> {
    return getEntityManager().count(Producto, { activo: true });
  }

  public async findRandom(cantidad: number): Promise<Producto[]> {
    const em = getEntityManager();
    const rows = await em.getConnection().execute<Array<{ idproducto: number }>>(
      'select idproducto from producto where activo = ? order by rand() limit ?',
      [true, cantidad],
    );
    const productos = await em.find(Producto, {
      idproducto: { $in: rows.map(row => row.idproducto) },
    });
    const porId = new Map(productos.map(producto => [producto.idproducto, producto]));
    return rows.flatMap(row => {
      const producto = porId.get(row.idproducto);
      return producto ? [producto] : [];
    });
  }

  public async findOne(item: { id: string }): Promise<Producto | undefined> {
    return (await getEntityManager().findOne(Producto, {
      idproducto: Number.parseInt(item.id),
    })) ?? undefined;
  }

  public async findByName(nombre_prod: string): Promise<Producto | undefined> {
    return (await getEntityManager().findOne(Producto, {
      nombre_prod: nombre_prod.trim(),
      activo: true,
    })) ?? undefined;
  }

  public async findAllIncludeInactive(): Promise<Record<string, unknown>[]> {
    const productos = await getEntityManager().find(Producto, {}, {
      orderBy: { activo: 'DESC', nombre_prod: 'ASC' },
    });
    return productos.map(producto => ({
      ...producto.toJSON(),
      estado_texto: producto.activo ? 'Activo' : 'Inactivo',
    }));
  }

  private async tipoProductoExists(id_tipoprod: number): Promise<boolean> {
    return (await getEntityManager().count(TipoProducto, { idtipo_producto: id_tipoprod })) > 0;
  }

  public async add(item: Producto): Promise<Producto> {
    if (!item.id_tipoprod || !(await this.tipoProductoExists(item.id_tipoprod))) {
      throw new Error('El tipo de producto especificado no existe');
    }

    const em = getEntityManager();
    const existente = await em.findOne(Producto, {
      nombre_prod: item.nombre_prod.trim(),
      activo: true,
    });
    if (existente) throw new Error('Ya existe un producto con ese nombre');

    const producto = em.create(Producto, {
      nombre_prod: item.nombre_prod,
      precio: item.precio,
      desc_prod: item.desc_prod,
      cant_stock: item.cant_stock,
      imagen: item.imagen,
      TipoProducto: em.getReference(TipoProducto, item.id_tipoprod),
      activo: item.activo ?? true,
    });
    await em.persistAndFlush(producto);
    return producto;
  }

  public async countPedidosAsociados(id_producto: number): Promise<{
    total_pedidos: number;
    pedidos_activos: number;
  }> {
    const em = getEntityManager();
    const lineas = await em.find(ProductosPedido, {
      producto: { idproducto: id_producto },
    }, {
      populate: ['pedido'],
    });
    return {
      total_pedidos: lineas.length,
      pedidos_activos: lineas.filter(linea =>
        ['pendiente', 'confirmado', 'preparando'].includes(linea.pedido?.estado_pedido),
      ).length,
    };
  }

  public async update(id: string, item: Partial<Producto>): Promise<Producto | undefined> {
    const productoId = Number.parseInt(id);
    const em = getEntityManager();
    const producto = await em.findOne(Producto, { idproducto: productoId });
    if (!producto) throw new Error('Producto no encontrado');

    if (item.id_tipoprod !== undefined && item.id_tipoprod !== producto.id_tipoprod) {
      if (!(await this.tipoProductoExists(item.id_tipoprod))) {
        throw new Error('El tipo de producto especificado no existe');
      }
      producto.TipoProducto = em.getReference(TipoProducto, item.id_tipoprod);
    }

    if (item.nombre_prod && item.nombre_prod.trim() !== producto.nombre_prod) {
      const existente = await em.findOne(Producto, {
        nombre_prod: item.nombre_prod.trim(),
        activo: true,
      });
      if (existente && existente.idproducto !== productoId) {
        throw new Error('Ya existe un producto con ese nombre');
      }
    }

    if (item.nombre_prod !== undefined) producto.nombre_prod = item.nombre_prod;
    if (item.precio !== undefined) producto.precio = item.precio;
    if (item.desc_prod !== undefined) producto.desc_prod = item.desc_prod;
    if (item.cant_stock !== undefined) producto.cant_stock = item.cant_stock;
    if (item.imagen !== undefined) producto.imagen = item.imagen;
    if (item.activo !== undefined) producto.activo = item.activo;
    await em.flush();
    return producto;
  }

  public async delete(item: { id: string }): Promise<Producto | undefined> {
    const em = getEntityManager();
    const producto = await em.findOne(Producto, { idproducto: Number.parseInt(item.id) });
    if (!producto) return undefined;

    const pedidosAsociados = await em.count(ProductosPedido, {
      producto: { idproducto: producto.idproducto },
    });
    if (pedidosAsociados > 0) {
      producto.activo = false;
      await em.flush();
    } else {
      await em.removeAndFlush(producto);
    }
    return producto;
  }

  public async reactivate(item: { id: string }): Promise<Producto | undefined> {
    const em = getEntityManager();
    const producto = await em.findOne(Producto, { idproducto: Number.parseInt(item.id) });
    if (!producto) return undefined;
    producto.activo = true;
    await em.flush();
    return producto;
  }

  public async findByTipoProducto(idTipoProducto: number): Promise<Record<string, unknown>[]> {
    const productos = await getEntityManager().find(Producto, {
      TipoProducto: { idtipo_producto: idTipoProducto },
      activo: true,
    }, {
      populate: ['TipoProducto'],
      orderBy: { nombre_prod: 'ASC' },
    });

    return productos.map(producto => ({
      ...producto.toJSON(),
      nombre_tipo: producto.TipoProducto?.nombre_tipo,
    }));
  }
}
