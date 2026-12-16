import 'dotenv/config';
import { MikroORM } from '@mikro-orm/mysql';
import { Migrator } from '@mikro-orm/migrations';
import { Usuario } from '../../models/usuario.model.js';
import { Producto } from '../../models/producto.model.js';
import { TipoProducto } from '../../models/tipoproducto.model.js';
import { Pedido } from '../../models/pedido.model.js';
import { ProductosPedido } from '../../models/prod_ped.model.js';

let orm: MikroORM | undefined;

function getDatabaseOptions() {
  const isTest = process.env.NODE_ENV === 'test';
  const dbName = isTest ? process.env.DB_NAME_TEST : process.env.DB_NAME;
  const user = process.env.DB_USER;
  const password = process.env.DB_PASS;

  if (!dbName || !user || password === undefined) {
    const requiredName = isTest ? 'DB_NAME_TEST' : 'DB_NAME';
    throw new Error(`${requiredName}, DB_USER y DB_PASS deben estar configurados`);
  }

  return {
    dbName,
    user,
    password,
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
  };
}

export async function connectDatabase(): Promise<void> {
  if (!orm) {
    orm = await MikroORM.init({
      ...getDatabaseOptions(),
      entities: [Usuario, Producto, TipoProducto, Pedido, ProductosPedido],
      extensions: [Migrator],
      migrations: {
        path: './dist/shared/db/migrations',
        pathTs: './src/shared/db/migrations',
        allOrNothing: false,
      },
      debug: false,
    });
  }

  await orm.em.getConnection().execute('select 1');
  console.log('✅ Conexión a MySQL con MikroORM exitosa');
}

export function getOrm(): MikroORM {
  if (!orm) {
    throw new Error('La conexión a la base de datos no fue inicializada');
  }
  return orm;
}

export function getEntityManager() {
  return getOrm().em.fork();
}

export async function closeDatabase(): Promise<void> {
  if (orm) {
    await orm.close();
    orm = undefined;
  }
}
