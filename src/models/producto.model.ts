import 'reflect-metadata';
import { Entity, ManyToOne, OptionalProps, PrimaryKey, PrimaryKeyProp, Property } from '@mikro-orm/core';
import { TipoProducto as TipoProductoEntity } from './tipoproducto.model.js';
import type { TipoProducto } from './tipoproducto.model.js';
import { OrmEntity } from './base.model.js';

@Entity({ tableName: 'producto' })
export class Producto extends OrmEntity {
  [PrimaryKeyProp]?: 'idproducto';
  [OptionalProps]?: 'idproducto' | 'desc_prod' | 'cant_stock' | 'imagen' | 'activo' | 'id_tipoprod';

  @PrimaryKey({ fieldName: 'idproducto', autoincrement: true })
  idproducto!: number;

  @Property({ length: 255 })
  nombre_prod!: string;

  @Property({ columnType: 'decimal(10,2)' })
  precio!: number;

  @Property({ length: 1000, nullable: true })
  desc_prod: string | null = null;

  @Property({ nullable: true, default: 0 })
  cant_stock: number | null = 0;

  @Property({ nullable: true, length: 255 })
  imagen: string | null = null;

  @ManyToOne(() => TipoProductoEntity, {
    fieldName: 'id_tipoprod',
    nullable: false,
    createForeignKeyConstraint: false,
  })
  TipoProducto!: TipoProducto;

  @Property({ default: true })
  activo = true;

  get id_tipoprod(): number {
    return this.TipoProducto.idtipo_producto;
  }

  toJSON(): Record<string, unknown> {
    const data = super.toJSON();
    if (!this.TipoProducto?.isInitialized()) delete data.TipoProducto;
    return { ...data, id_tipoprod: this.id_tipoprod };
  }
}
