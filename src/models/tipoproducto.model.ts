import 'reflect-metadata';
import { Entity, OptionalProps, PrimaryKey, PrimaryKeyProp, Property } from '@mikro-orm/core';
import { OrmEntity } from './base.model.js';

@Entity({ tableName: 'tipo_producto' })
export class TipoProducto extends OrmEntity {
  [PrimaryKeyProp]?: 'idtipo_producto';
  [OptionalProps]?: 'idtipo_producto' | 'desc_tipo';

  @PrimaryKey({ fieldName: 'idtipo_producto', autoincrement: true })
  idtipo_producto!: number;

  @Property({ length: 45, unique: true })
  nombre_tipo!: string;

  @Property({ length: 1000, nullable: true })
  desc_tipo: string | null = null;
}
