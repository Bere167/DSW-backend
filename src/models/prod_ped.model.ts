import 'reflect-metadata';
import { Entity, ManyToOne, OptionalProps, PrimaryKey, PrimaryKeyProp, Property } from '@mikro-orm/core';
import { Producto as ProductoEntity } from './producto.model.js';
import type { Producto } from './producto.model.js';
import { Pedido as PedidoEntity } from './pedido.model.js';
import type { Pedido } from './pedido.model.js';
import { OrmEntity } from './base.model.js';

@Entity({ tableName: 'productos_pedido' })
export class ProductosPedido extends OrmEntity {
  [PrimaryKeyProp]?: 'id';
  [OptionalProps]?: 'id' | 'id_producto' | 'id_pedido';

  @PrimaryKey({ autoincrement: true })
  id!: number;

  @Property()
  cantidad!: number;

  @Property({ columnType: 'decimal(10,2)' })
  precio_unitario!: number;

  @Property({ columnType: 'decimal(10,2)' })
  precio_parcial!: number;

  @ManyToOne(() => ProductoEntity, {
    fieldName: 'id_producto',
    nullable: false,
    createForeignKeyConstraint: false,
  })
  producto!: Producto;

  @ManyToOne(() => PedidoEntity, {
    fieldName: 'id_pedido',
    nullable: false,
    createForeignKeyConstraint: false,
  })
  pedido!: Pedido;

  get id_producto(): number {
    return this.producto.idproducto;
  }

  get id_pedido(): number {
    return this.pedido.id_pedido;
  }

  toJSON(): Record<string, unknown> {
    const data = super.toJSON();
    if (!this.producto?.isInitialized()) delete data.producto;
    if (!this.pedido?.isInitialized()) delete data.pedido;
    return {
      ...data,
      id_producto: this.id_producto,
      id_pedido: this.id_pedido,
    };
  }
}
