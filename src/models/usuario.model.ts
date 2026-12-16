import 'reflect-metadata';
import {
  Collection,
  Entity,
  OptionalProps,
  PrimaryKey,
  PrimaryKeyProp,
  Property,
} from '@mikro-orm/core';
import { OrmEntity } from './base.model.js';

@Entity({ tableName: 'usuario' })
export class Usuario extends OrmEntity {
  [PrimaryKeyProp]?: 'id_usuario';
  [OptionalProps]?: 'id_usuario' | 'tipo_usuario';

  @PrimaryKey({ fieldName: 'id_usuario', autoincrement: true })
  id_usuario!: number;

  @Property({ length: 50, unique: true })
  user_usuario!: string;

  @Property({ length: 255 })
  contraseña!: string;

  @Property({ length: 100, unique: true })
  email_usuario!: string;

  @Property({ columnType: 'bigint' })
  tel_usuario!: number;

  @Property({ length: 255 })
  direccion_usuario!: string;

  @Property({ length: 100 })
  nombre_usuario!: string;

  @Property({ length: 100 })
  apellido_usuario!: string;

  @Property({ default: 2 })
  tipo_usuario = 2;

  toJSON(): Record<string, unknown> {
    const data = super.toJSON();
    delete data.contraseña;
    return data;
  }
}
