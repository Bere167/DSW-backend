import { Migration } from '@mikro-orm/migrations';

export class Migration202612140001InitialSchema extends Migration {
  isTransactional(): boolean {
    return false;
  }

  async up(): Promise<void> {
    const productoTable = await this.execute("show tables like 'producto'");
    const productoExists = Array.isArray(productoTable) && productoTable.length > 0;
    const activoColumn = productoExists
      ? await this.execute("show columns from `producto` like 'activo'")
      : [];
    const needsActivoColumn = productoExists
      && Array.isArray(activoColumn)
      && activoColumn.length === 0;

    this.addSql(`
      create table if not exists \`tipo_producto\` (
        \`idtipo_producto\` int not null auto_increment primary key,
        \`nombre_tipo\` varchar(45) not null unique,
        \`desc_tipo\` varchar(1000) null
      ) engine=InnoDB default charset=utf8mb4;
    `);
    this.addSql(`
      create table if not exists \`usuario\` (
        \`id_usuario\` int not null auto_increment primary key,
        \`user_usuario\` varchar(50) not null unique,
        \`contraseña\` varchar(255) not null,
        \`email_usuario\` varchar(100) not null unique,
        \`tel_usuario\` bigint not null,
        \`direccion_usuario\` varchar(255) not null,
        \`nombre_usuario\` varchar(100) not null,
        \`apellido_usuario\` varchar(100) not null,
        \`tipo_usuario\` int not null default 2
      ) engine=InnoDB default charset=utf8mb4;
    `);
    this.addSql(`
      create table if not exists \`producto\` (
        \`idproducto\` int not null auto_increment primary key,
        \`nombre_prod\` varchar(255) not null,
        \`precio\` decimal(10,2) not null,
        \`desc_prod\` varchar(1000) null,
        \`cant_stock\` int null default 0,
        \`imagen\` varchar(255) null,
        \`id_tipoprod\` int not null,
        \`activo\` tinyint(1) not null default 1
      ) engine=InnoDB default charset=utf8mb4;
    `);
    this.addSql(`
      create table if not exists \`pedido\` (
        \`id_pedido\` int not null auto_increment primary key,
        \`fecha_pedido\` datetime not null,
        \`estado_pedido\` varchar(255) not null,
        \`total_pedido\` decimal(10,2) not null,
        \`id_usuario\` int not null
      ) engine=InnoDB default charset=utf8mb4;
    `);
    this.addSql(`
      create table if not exists \`productos_pedido\` (
        \`id\` int not null auto_increment primary key,
        \`cantidad\` int not null,
        \`precio_unitario\` decimal(10,2) not null,
        \`precio_parcial\` decimal(10,2) not null,
        \`id_producto\` int not null,
        \`id_pedido\` int not null
      ) engine=InnoDB default charset=utf8mb4;
    `);

    if (needsActivoColumn) {
      this.addSql('alter table `producto` add column `activo` tinyint(1) not null default 1;');
    }
  }

  async down(): Promise<void> {
    this.addSql('drop table if exists `productos_pedido`;');
    this.addSql('drop table if exists `pedido`;');
    this.addSql('drop table if exists `producto`;');
    this.addSql('drop table if exists `usuario`;');
    this.addSql('drop table if exists `tipo_producto`;');
  }
}
