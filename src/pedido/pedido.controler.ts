import { Request, Response, NextFunction } from "express"
import { PedidoRepository } from "./pedido.repository.js"
import { ProductosPedido } from "../models/prod_ped.model.js";
import { Producto } from "../models/producto.model.js";
import { Pedido } from "../models/pedido.model.js";
import { getEntityManager } from '../shared/db/orm.js';
import { isOrderStatus, canTransitionOrderStatus, type OrderStatus } from '../shared/orderStatus.js';
import { normalizeCartItems } from '../shared/cart.js';

declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

const repository = new PedidoRepository()

function sanitizePedidoInput(req: Request, res: Response, next: NextFunction) {

  req.body.sanitizedInput = {
    fecha_pedido: req.body.fecha_pedido,
    estado_pedido: req.body.estado_pedido,
    total_pedido: req.body.total_pedido,
  }

  // El ID viene del token JWT
  req.body.sanitizedInput.id_usuario = req.user?.id; // Del middleware validateToken

  // Elimina campos undefined
  Object.keys(req.body.sanitizedInput).forEach((key) => {
    if (req.body.sanitizedInput[key] === undefined) {
      delete req.body.sanitizedInput[key]
    }
  })
  next()
}

async function findAll(req: Request, res: Response) {
  const page = Math.max(1, Number.parseInt(req.query.page as string) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit as string) || 10));
  const [pedidos, total] = await Promise.all([
    repository.findAll(page, limit),
    repository.count(),
  ]);
  const pedidosFormateados = pedidos?.map(p => ({
    id_pedido: p.id_pedido,
    fecha_pedido: p.fecha_pedido,
    total_pedido: p.total_pedido,
    estado_pedido: p.estado_pedido,
    id_usuario: p.id_usuario,
    email_usuario: p.usuario?.email_usuario,
    nombre_usuario: p.usuario?.nombre_usuario,
    productos: p.productosPedido?.map((pp: ProductosPedido) => ({
      nombre: pp.producto?.nombre_prod ?? '',
      cantidad: pp.cantidad
    })) ?? []
  })) ?? [];
  res.json({
    data: pedidosFormateados,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

async function findOne(req: Request, res: Response) {
  const id = req.params.id;
  const pedido = await repository.findOne({ id });
  if (!pedido) {
    return res.status(404).send({ message: 'Pedido no encontrado' });
  }

  res.json({
    data: {
      id_pedido: pedido.id_pedido,
      fecha_pedido: pedido.fecha_pedido,
      total_pedido: pedido.total_pedido,
      estado_pedido: pedido.estado_pedido,
      id_usuario: pedido.id_usuario,
      email_usuario: pedido.usuario?.email_usuario,
      nombre_usuario: pedido.usuario?.nombre_usuario,
      productos: pedido.productosPedido?.map((pp: ProductosPedido) => ({
        nombre: pp.producto?.nombre_prod ?? '',
        cantidad: pp.cantidad
      })) ?? []
    }
  });
}

async function findByFecha(req: Request, res: Response) {
  const fecha = req.query.fecha as string;

  if (!fecha) {
    return res.status(400).json({ message: 'Fecha es requerida (formato: YYYY-MM-DD)' });
  }

  try {
    const pedidos = await repository.findByFecha(fecha);

    if (!pedidos || pedidos.length === 0) {
      return res.status(404).json({
        message: 'No se encontraron pedidos para esa fecha',
        fecha_buscada: fecha
      });
    }

    // Formatear productos como array de objetos
    const pedidosFormateados = pedidos.map(p => ({
      id_pedido: p.id_pedido,
      fecha_pedido: p.fecha_pedido,
      total_pedido: p.total_pedido,
      estado_pedido: p.estado_pedido,
      id_usuario: p.id_usuario,
      email_usuario: p.usuario?.email_usuario,
      nombre_usuario: p.usuario?.nombre_usuario,
      productos: p.productosPedido?.map((pp: ProductosPedido) => ({
        nombre: pp.producto?.nombre_prod ?? '',
        cantidad: pp.cantidad
      })) ?? []
    }));

    res.json({
      data: pedidosFormateados,
      fecha_buscada: fecha,
      total_encontrados: pedidosFormateados.length
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Error buscando por fecha' });
  }
}

async function findByEmail(req: Request, res: Response) {
  const email = req.query.email as string;

  if (!email) {
    return res.status(400).json({ message: 'Email es requerido' });
  }

  try {
    const pedidos = await repository.findByEmail(email);

    const pedidosFormateados = pedidos?.map(p => ({
      id_pedido: p.id_pedido,
      fecha_pedido: p.fecha_pedido,
      total_pedido: p.total_pedido,
      estado_pedido: p.estado_pedido,
      id_usuario: p.id_usuario,
      email_usuario: p.usuario?.email_usuario,
      nombre_usuario: p.usuario?.nombre_usuario,
      productos: p.productosPedido?.map((pp: ProductosPedido) => ({
        nombre: pp.producto?.nombre_prod ?? '',
        cantidad: pp.cantidad
      })) ?? []
    })) ?? [];

    res.json({ data: pedidosFormateados });
  } catch (error: any) {
    res.status(500).json({ error: 'Error buscando por email' });
  }
}

async function getMisPedidos(req: Request, res: Response) {
  const idUsuario = req.user?.id; // Del token JWT

  try {
    const pedidos = await repository.findByUsuario(idUsuario);

    const pedidosFormateados = pedidos?.map(p => ({
      id_pedido: p.id_pedido,
      fecha_pedido: p.fecha_pedido,
      total_pedido: p.total_pedido,
      estado_pedido: p.estado_pedido,
      id_usuario: p.id_usuario,
      email_usuario: p.usuario?.email_usuario,
      nombre_usuario: p.usuario?.nombre_usuario,
      productos: p.productosPedido?.map((pp: ProductosPedido) => ({
        nombre: pp.producto?.nombre_prod ?? '',
        cantidad: pp.cantidad
      })) ?? []
    })) ?? [];

    res.json({ data: pedidosFormateados });
  } catch (error: any) {
    res.status(500).json({ error: 'Error obteniendo pedidos del usuario' });
  }
}

async function add(req: Request, res: Response) {
  const { id_usuario, productos, estado_pedido } = req.body;

  // Validaciones básicas
  if (!id_usuario || !Array.isArray(productos) || productos.length === 0) {
    return res.status(400).json({ message: 'Debe indicar un usuario y al menos un producto' });
  }
  for (const item of productos) {
    if (!item.id_producto || !item.cantidad || item.cantidad <= 0) {
      return res.status(400).json({ message: 'Cada producto debe tener id_producto y cantidad mayor a 0' });
    }
  }

  try {
    const productosNormalizados = normalizeCartItems(productos);
    const pedido = await repository.add({
      id_usuario,
      productos: productosNormalizados,
      estado_pedido: estado_pedido ?? 'pendiente'
    });

    res.status(201).json({
      message: 'Pedido creado correctamente',
      data: pedido
    });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
}


/*no hacemos update porque no se puede modificar un pedido, solo su estado*/
async function updateEstado(req: Request, res: Response) {
  const id = req.params.id;
  const { estado_pedido } = req.body;

  if (!isOrderStatus(estado_pedido)) {
    return res.status(400).json({
      message: 'Estado inválido. Valores permitidos: pendiente, preparando, entregado, cancelado'
    });
  }

  // Buscar el pedido
  const pedido = await repository.findOne({ id });
  if (!pedido) {
    return res.status(404).json({ message: 'Pedido no encontrado' });
  }

  const nextStatus = estado_pedido.trim().toLowerCase() as OrderStatus;

  if (!canTransitionOrderStatus(pedido.estado_pedido, nextStatus)) {
    return res.status(409).json({
      message: `No se puede cambiar el estado de ${pedido.estado_pedido} a ${nextStatus}`
    });
  }

  // Actualizar solo el estado
  const updated = await repository.update(id, { estado_pedido: nextStatus } as Pedido);
  if (!updated) {
    return res.status(404).json({ message: 'No se pudo actualizar el estado del pedido' });
  }
  return res.status(200).json({ message: 'Estado del pedido actualizado', data: updated });
}

async function marcarComoEntregado(req: Request, res: Response) {
  const id = req.params.id;

  try {
    const pedido = await repository.findOne({ id });
    if (!pedido) {
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }

    // Verificar que esté preparando
    if (pedido.estado_pedido.toLowerCase() !== 'preparando') {
      return res.status(409).json({
        message: 'Solo se pueden entregar pedidos en preparación'
      });
    }
    // Marcar como entregado
    const updated = await repository.update(id, { estado_pedido: 'entregado' } as Pedido);

    return res.status(200).json({
      message: 'Pedido marcado como entregado',
      data: updated
    });

  } catch (error: any) {
    return res.status(500).json({ message: error.message });
  }
}


async function remove(req: Request, res: Response) {
  const id = req.params.id;

  try {
    const pedido = await repository.delete({ id });

    if (!pedido) {
      return res.status(404).json({
        message: 'Pedido no encontrado'
      });
    }

    // Mensaje diferente según si restauró stock o no
    const mensaje = pedido.estado_pedido === 'entregado'
      //si es verdadero (pedido entregado)
      ? 'Pedido eliminado exitosamente'
      //si es falso (pedido pendiente)
      : 'Pedido eliminado y stock restaurado';

    return res.status(200).json({ message: mensaje });

  } catch (error: any) {
    return res.status(400).json({
      message: error.message || 'Error al eliminar el pedido'
    });
  }
}

// Crear pedido desde carrito (e-commerce)
async function createFromCart(req: Request, res: Response) {
  const { items } = req.body;
  const idUsuario = req.user?.id; // Del token JWT

  if (!idUsuario) {
    return res.status(401).json({ message: 'Usuario no autenticado' });
  }

  // Validar que hay items
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'El carrito está vacío' });
  }

  // Validar estructura de items
  for (const item of items) {
    if (!item.id_producto || !item.cantidad || item.cantidad <= 0) {
      return res.status(400).json({
        message: 'Cada item debe tener id_producto y cantidad válida'
      });
    }
  }

  try {
    const itemsNormalizados = normalizeCartItems(items);
    const pedido = await repository.crearDesdeCarrito(idUsuario, itemsNormalizados);
    res.status(201).json({
      message: 'Pedido creado exitosamente',
      data: pedido
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
}

// Obtener precios actuales (sin login)
async function obtenerPreciosProductos(req: Request, res: Response) {
  const { productos } = req.body; // Array de IDs: [1, 3, 5]

  if (!productos || !Array.isArray(productos)) {
    return res.status(400).json({ message: 'Array de productos requerido' });
  }

  try {
    const productosData = await getEntityManager().find(Producto, {
      idproducto: { $in: productos },
      activo: true,
    }, {
      fields: ['idproducto', 'nombre_prod', 'precio', 'cant_stock'],
    });

    res.json({
      data: productosData.map(producto => ({
        idproducto: producto.idproducto,
        nombre_prod: producto.nombre_prod,
        precio: producto.precio,
        stock: producto.cant_stock,
      })),
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error obteniendo precios' });
  }
}

export { sanitizePedidoInput, findAll, findOne, findByFecha, findByEmail, getMisPedidos, add, createFromCart, updateEstado, remove, obtenerPreciosProductos, marcarComoEntregado }