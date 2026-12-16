import 'reflect-metadata';
import {
  Collection,
  Entity,
  ManyToOne,
  OneToMany,
  OptionalProps,
  PrimaryKey,
  PrimaryKeyProp,
  Property,
} from '@mikro-orm/core';
import { Usuario as UsuarioEntity } from './usuario.model.js';
import type { Usuario } from './usuario.model.js';
import { ProductosPedido as ProductosPedidoEntity } from './prod_ped.model.js';
import type { ProductosPedido } from './prod_ped.model.js';
import { OrmEntity } from './base.model.js';

@Entity({ tableName: 'pedido' })
export class Pedido extends OrmEntity {
  [PrimaryKeyProp]?: 'id_pedido';
  [OptionalProps]?: 'id_pedido' | 'id_usuario';

  @PrimaryKey({ fieldName: 'id_pedido', autoincrement: true })
  id_pedido!: number;

  @Property()
  fecha_pedido!: Date;

  @Property({ length: 255 })
  estado_pedido!: string;

  @Property({ columnType: 'decimal(10,2)' })
  total_pedido!: number;

  @ManyToOne(() => UsuarioEntity, {
    fieldName: 'id_usuario',
    nullable: false,
    createForeignKeyConstraint: false,
  })
  usuario!: Usuario;

  @OneToMany(() => ProductosPedidoEntity, item => item.pedido)
  productosPedido = new Collection<ProductosPedido>(this);

  get id_usuario(): number {
    return this.usuario.id_usuario;
  }

  toJSON(): Record<string, unknown> {
    const data = super.toJSON();
    if (this.usuario?.isInitialized()) {
      data.usuario = {
        id_usuario: this.usuario.id_usuario,
        email_usuario: this.usuario.email_usuario,
        nombre_usuario: this.usuario.nombre_usuario,
      };
    } else {
      delete data.usuario;
    }

    if (this.productosPedido.isInitialized()) {
      data.productosPedido = this.productosPedido.getItems().map(linea => {
        const lineaData = linea.toJSON();
        if (linea.producto?.isInitialized()) {
          lineaData.producto = { nombre_prod: linea.producto.nombre_prod };
        }
        return lineaData;
      });
    } else {
      delete data.productosPedido;
    }

    return { ...data, id_usuario: this.id_usuario };
  }
}
