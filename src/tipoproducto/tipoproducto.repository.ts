import { Repository } from '../shared/repository.js';
import { getEntityManager } from '../shared/db/orm.js';
import { TipoProducto } from '../models/tipoproducto.model.js';
import { Producto } from '../models/producto.model.js';

export class TipoProductoRepository implements Repository<TipoProducto> {
  public async findAll(): Promise<TipoProducto[]> {
    return getEntityManager().find(TipoProducto, {}, {
      orderBy: { nombre_tipo: 'ASC' },
    });
  }

  public async findOne(item: { id: string }): Promise<TipoProducto | undefined> {
    return (await getEntityManager().findOne(TipoProducto, {
      idtipo_producto: Number.parseInt(item.id),
    })) ?? undefined;
  }

  public async findByName(nombre: string): Promise<TipoProducto | undefined> {
    return (await getEntityManager().findOne(TipoProducto, {
      nombre_tipo: nombre.trim(),
    })) ?? undefined;
  }

  public async add(item: { nombre_tipo: string; desc_tipo?: string }): Promise<TipoProducto> {
    const em = getEntityManager();
    const tipo = em.create(TipoProducto, item);
    await em.persistAndFlush(tipo);
    return tipo;
  }

  public async update(id: string, item: Partial<TipoProducto>): Promise<TipoProducto | undefined> {
    const em = getEntityManager();
    const tipo = await em.findOne(TipoProducto, { idtipo_producto: Number.parseInt(id) });
    if (!tipo) return undefined;

    if (item.nombre_tipo !== undefined) tipo.nombre_tipo = item.nombre_tipo;
    if (item.desc_tipo !== undefined) tipo.desc_tipo = item.desc_tipo;
    await em.flush();
    return tipo;
  }

  public async delete(item: { id: string }): Promise<TipoProducto> {
    const tipoId = Number.parseInt(item.id);
    const em = getEntityManager();
    const tipo = await em.findOne(TipoProducto, tipoId);
    if (!tipo) throw new Error('Tipo de producto no encontrado');

    const productosAsociados = await em.count(Producto, {
      TipoProducto: { idtipo_producto: tipoId },
    });
    if (productosAsociados > 0) {
      throw new Error('No se puede eliminar: hay productos asociados a este tipo.');
    }

    await em.removeAndFlush(tipo);
    return tipo;
  }
}
