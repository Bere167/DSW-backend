import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from './app.js';
import { closeDatabase, connectDatabase, getEntityManager, getOrm } from './shared/db/orm.js';
import { TipoProducto } from './models/tipoproducto.model.js';
import { Producto } from './models/producto.model.js';
import { Pedido } from './models/pedido.model.js';
import { Usuario } from './models/usuario.model.js';

beforeAll(async () => {
  await connectDatabase();
  await getOrm().schema.refreshDatabase();
});

afterAll(async () => {
  await closeDatabase();
});

describe('HTTP integration with test database', () => {
  it('registers a client and rejects a second request for the same user', async () => {
    const payload = {
      user_usuario: 'integracion1',
      contraseña: 'ClaveSegura123',
      email_usuario: 'integracion1@example.com',
      tel_usuario: 123456789,
      direccion_usuario: 'Calle 123',
      nombre_usuario: 'Integracion',
      apellido_usuario: 'Prueba',
    };

    const first = await request(app).post('/api/usuario/add').send(payload);
    expect(first.status).toBe(201);
    expect(first.body.data.tipo_usuario).toBe(2);
    expect(first.body.data).not.toHaveProperty('contraseña');

    const duplicate = await request(app).post('/api/usuario/add').send(payload);
    expect(duplicate.status).toBe(409);
  });

  it('logs in and exposes the profile with a Bearer token', async () => {
    const login = await request(app).post('/api/usuario/login').send({
      user_usuario: 'integracion1',
      contraseña: 'ClaveSegura123',
    });

    expect(login.status).toBe(200);
    expect(login.body.token).toBeTruthy();

    const profile = await request(app)
      .get('/api/usuario/profile')
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(profile.status).toBe(200);
    expect(profile.body.data.user_usuario).toBe('integracion1');
    expect(profile.body.data).not.toHaveProperty('contraseña');
  });

  it('creates a cart order and decreases stock for repeated products', async () => {
    const em = getEntityManager();
    const tipo = em.create(TipoProducto, { nombre_tipo: 'Integración', desc_tipo: 'Pruebas' });
    await em.persistAndFlush(tipo);
    const producto = em.create(Producto, {
      nombre_prod: 'Producto integración',
      precio: 100,
      desc_prod: 'Producto creado para pruebas',
      cant_stock: 5,
      imagen: null,
      TipoProducto: tipo,
      activo: true,
    });
    await em.persistAndFlush(producto);

    const login = await request(app).post('/api/usuario/login').send({
      user_usuario: 'integracion1',
      contraseña: 'ClaveSegura123',
    });

    const perfil = await request(app)
      .get('/api/usuario/profile')
      .set('Authorization', `Bearer ${login.body.token}`);

    const pedido = await request(app)
      .post('/api/pedido/crear-desde-carrito')
      .set('Authorization', `Bearer ${login.body.token}`)
      .send({
        items: [
          { id_producto: producto.idproducto, cantidad: 1 },
          { id_producto: producto.idproducto, cantidad: 2 },
        ],
      });

    expect(pedido.status).toBe(201);
    await em.refresh(producto);
    expect(producto.cant_stock).toBe(2);
    expect(perfil.status).toBe(200);
  });

  it('rejects an order when stock is insufficient', async () => {
    const em = getEntityManager();
    const tipo = await em.findOneOrFail(TipoProducto, { nombre_tipo: 'Integración' });
    const producto = em.create(Producto, {
      nombre_prod: 'Producto sin stock suficiente',
      precio: 50,
      cant_stock: 1,
      imagen: null,
      TipoProducto: tipo,
      activo: true,
    });
    await em.persistAndFlush(producto);

    const login = await request(app).post('/api/usuario/login').send({
      user_usuario: 'integracion1',
      contraseña: 'ClaveSegura123',
    });

    const response = await request(app)
      .post('/api/pedido/crear-desde-carrito')
      .set('Authorization', `Bearer ${login.body.token}`)
      .send({ items: [{ id_producto: producto.idproducto, cantidad: 2 }] });

    expect(response.status).toBe(400);
    await em.refresh(producto);
    expect(producto.cant_stock).toBe(1);
  });

  it('rejects invalid order state transitions', async () => {
    const em = getEntityManager();
    const usuario = await em.findOneOrFail(Usuario, { user_usuario: 'integracion1' });
    usuario.tipo_usuario = 1;
    await em.flush();

    const login = await request(app).post('/api/usuario/login').send({
      user_usuario: 'integracion1',
      contraseña: 'ClaveSegura123',
    });

    const pedido = await em.findOne(Pedido, { estado_pedido: 'pendiente' });
    expect(pedido).toBeTruthy();

    const response = await request(app)
      .put(`/api/pedido/${pedido!.id_pedido}/estado`)
      .set('Authorization', `Bearer ${login.body.token}`)
      .send({ estado_pedido: 'entregado' });

    expect(response.status).toBe(409);
    usuario.tipo_usuario = 2;
    await em.flush();
  });

  it('restores stock when deleting a pending order', async () => {
    const em = getEntityManager();
    const usuario = await em.findOneOrFail(Usuario, { user_usuario: 'integracion1' });
    usuario.tipo_usuario = 1;
    await em.flush();

    const login = await request(app).post('/api/usuario/login').send({
      user_usuario: 'integracion1',
      contraseña: 'ClaveSegura123',
    });

    const pedido = await em.findOne(Pedido, { estado_pedido: 'pendiente' });
    expect(pedido).toBeTruthy();

    const producto = await em.findOneOrFail(Producto, { nombre_prod: 'Producto integración' });
    const stockAntes = producto.cant_stock ?? 0;

    const response = await request(app)
      .delete(`/api/pedido/${pedido!.id_pedido}`)
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(response.status).toBe(200);
    await em.refresh(producto);
    expect(producto.cant_stock).toBe(stockAntes + 3);
    usuario.tipo_usuario = 2;
    await em.flush();
  });

  it('rejects profile edits that try to change the role', async () => {
    const login = await request(app).post('/api/usuario/login').send({
      user_usuario: 'integracion1',
      contraseña: 'ClaveSegura123',
    });

    const update = await request(app)
      .put('/api/usuario/profile')
      .set('Authorization', `Bearer ${login.body.token}`)
      .send({ nombre_usuario: 'NuevoNombre', tipo_usuario: 1 });

    expect(update.status).toBe(200);

    const profile = await request(app)
      .get('/api/usuario/profile')
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(profile.body.data.nombre_usuario).toBe('NuevoNombre');
    expect(profile.body.data.tipo_usuario).toBe(2);
  });
});
