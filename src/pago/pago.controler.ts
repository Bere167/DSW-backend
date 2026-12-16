import { Request, Response } from 'express';
import { MercadoPagoConfig, Preference, Payment } from 'mercadopago';
import { Pedido } from '../models/pedido.model.js';
import { ProductosPedido } from '../models/prod_ped.model.js';
import { Producto } from '../models/producto.model.js';
import { Usuario } from '../models/usuario.model.js';
import { LockMode } from '@mikro-orm/core';
import { getEntityManager } from '../shared/db/orm.js';
import { getPedidoStatusAfterPayment, shouldRestoreStock } from './paymentStatus.js';

function getMercadoPagoClient(): MercadoPagoConfig {
  const accessToken = process.env.MP_ACCESS_TOKEN?.trim();
  if (!accessToken) {
    throw new Error('MP_ACCESS_TOKEN no está configurado');
  }

  return new MercadoPagoConfig({
    accessToken,
    options: { timeout: 5000 },
  });
}

export async function crearPreferencia(req: Request, res: Response): Promise<void> {
  try {
    const idPedido = Number(req.params.idPedido);
    if (!Number.isInteger(idPedido) || idPedido <= 0) {
      res.status(400).json({ message: 'ID de pedido inválido' });
      return;
    }

    const pedido = await getEntityManager().findOne(Pedido, { id_pedido: idPedido }, {
      populate: ['usuario', 'productosPedido.producto'],
    });

    if (!pedido) {
      res.status(404).json({ message: 'Pedido no encontrado' });
      return;
    }

    const user = (req as any).user;
    if (user.tipo_usuario !== 1 && pedido.id_usuario !== user.id) {
      res.status(403).json({ message: 'No tiene permisos para pagar este pedido' });
      return;
    }

    const items = pedido.productosPedido.getItems().map(item => ({
      id: String(item.id_producto),
      title: item.producto?.nombre_prod ?? `Producto ${item.id_producto}`,
      quantity: item.cantidad,
      currency_id: 'ARS',
      unit_price: Number(item.precio_unitario),
    }));

    if (items.length === 0) {
      res.status(400).json({ message: 'El pedido no tiene productos' });
      return;
    }

    const frontendUrl = (process.env.MP_FRONTEND_URL || 'http://127.0.0.1:5173').replace(/\/$/, '');
    const backendUrl = process.env.MP_BACKEND_URL?.replace(/\/$/, '');

    const preference = new Preference(getMercadoPagoClient());
    const result = await preference.create({
      body: {
        external_reference: String(pedido.id_pedido),
        items,
        payer: pedido.usuario?.email_usuario
          ? {
            name: pedido.usuario.nombre_usuario,
            email: pedido.usuario.email_usuario,
          }
          : undefined,
        auto_return: 'approved',
        back_urls: {
          success: `${frontendUrl}/pagos/success?pedido=${pedido.id_pedido}`,
          pending: `${frontendUrl}/pagos/pending?pedido=${pedido.id_pedido}`,
          failure: `${frontendUrl}/pagos/failure?pedido=${pedido.id_pedido}`,
        },
        notification_url: backendUrl ? `${backendUrl}/api/pago/webhook` : undefined,
      },
    });

    res.status(201).json({
      preferenceId: result.id,
      initPoint: result.init_point,
      sandboxInitPoint: result.sandbox_init_point,
      pedidoId: pedido.id_pedido,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error creando preferencia de pago';
    if (message.includes('MP_ACCESS_TOKEN')) {
      res.status(503).json({ message: 'Mercado Pago no está configurado. Falta MP_ACCESS_TOKEN' });
      return;
    }
    res.status(500).json({ message });
  }
}

export async function webhookPago(req: Request, res: Response): Promise<void> {
  const topic = String(req.query.type ?? req.query.topic ?? req.body?.type ?? '');
  if (topic !== 'payment') {
    res.status(200).json({ received: true });
    return;
  }

  const paymentId = Number(req.query['data.id'] ?? req.body?.data?.id);
  if (!Number.isInteger(paymentId) || paymentId <= 0) {
    res.status(400).json({ message: 'ID de pago inválido' });
    return;
  }

  try {
    const payment = await new Payment(getMercadoPagoClient()).get({ id: String(paymentId) });
    const pedidoId = Number(payment.external_reference);
    if (!Number.isInteger(pedidoId) || pedidoId <= 0) return;

    const em = getEntityManager();
    await em.transactional(async transaction => {
      const pedido = await transaction.findOne(Pedido, { id_pedido: pedidoId }, {
        lockMode: LockMode.PESSIMISTIC_WRITE,
      });
      if (!pedido) return;

      const paymentStatus = payment.status ?? '';
      const nextStatus = getPedidoStatusAfterPayment(paymentStatus);

      if (nextStatus === 'preparando') {
        if (pedido.estado_pedido === 'pendiente') {
          pedido.estado_pedido = 'preparando';
        }
        return;
      }

      if (nextStatus === 'cancelado') {
        if (shouldRestoreStock(pedido.estado_pedido, paymentStatus)) {
          const lineas = await transaction.find(ProductosPedido, {
            pedido: { id_pedido: pedidoId },
          }, {
            lockMode: LockMode.PESSIMISTIC_WRITE,
          });

          for (const linea of lineas) {
            const producto = await transaction.findOne(Producto, {
              idproducto: linea.id_producto,
            }, {
              lockMode: LockMode.PESSIMISTIC_WRITE,
            });
            if (producto) producto.cant_stock = (producto.cant_stock ?? 0) + linea.cantidad;
          }

          pedido.estado_pedido = 'cancelado';
        }
      }
    });
    res.status(200).json({ received: true, paymentId, pedidoId });
  } catch (error) {
    console.error('Error procesando webhook de Mercado Pago:', error);
    res.status(500).json({ message: 'No se pudo procesar el webhook' });
  }
}
