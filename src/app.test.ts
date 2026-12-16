import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from './app.js';

describe('HTTP API', () => {
  it('returns 404 for an unknown route', async () => {
    const response = await request(app).get('/api/ruta-inexistente');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Ruta no encontrada' });
  });

  it('rejects profile access without authentication', async () => {
    const response = await request(app).get('/api/usuario/profile');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: 'Token no proporcionado' });
  });

  it('rejects login with missing credentials', async () => {
    const response = await request(app)
      .post('/api/usuario/login')
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Datos inválidos');
    expect(response.body.errors).toHaveLength(2);
  });

  it('rejects product mutations without authentication', async () => {
    const response = await request(app)
      .post('/api/productos_pedido')
      .send({});

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: 'Token no proporcionado' });
  });

  it('rejects payment preference creation without authentication', async () => {
    const response = await request(app)
      .post('/api/pago/preferencia/1');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: 'Token no proporcionado' });
  });

  it('accepts unsupported Mercado Pago notifications safely', async () => {
    const response = await request(app)
      .post('/api/pago/webhook')
      .send({ type: 'merchant_order', data: { id: 123456 } });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ received: true });
  });

  it('exposes the OpenAPI document', async () => {
    const response = await request(app).get('/openapi.json');

    expect(response.status).toBe(200);
    expect(response.body.openapi).toBe('3.0.3');
  });

  it('rejects order status changes without authentication', async () => {
    const response = await request(app)
      .put('/api/pedido/1/estado')
      .send({ estado_pedido: 'entregado' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: 'Token no proporcionado' });
  });
});
