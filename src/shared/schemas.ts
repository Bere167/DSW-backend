import { z } from 'zod';

export const cartItemSchema = z.object({
  id_producto: z.coerce.number().int().positive(),
  cantidad: z.coerce.number().int().positive(),
});

export const cartSchema = z.object({
  items: z.array(cartItemSchema).min(1, 'El carrito está vacío'),
});

export const orderStatusSchema = z.object({
  estado_pedido: z.enum(['pendiente', 'preparando', 'entregado', 'cancelado']),
});

export const registerUserSchema = z.object({
  user_usuario: z.string().trim().min(1).max(50),
  contraseña: z.string().trim().min(6).max(255),
  email_usuario: z.string().trim().email().max(100),
  tel_usuario: z.coerce.number().int().positive(),
  direccion_usuario: z.string().trim().min(1).max(255),
  nombre_usuario: z.string().trim().min(1).max(100),
  apellido_usuario: z.string().trim().min(1).max(100),
});

export const loginUserSchema = z.object({
  user_usuario: z.string().trim().min(1),
  contraseña: z.string().min(1),
});

export const addProductSchema = z.object({
  nombre_prod: z.string().trim().min(1),
  precio: z.coerce.number().positive(),
  desc_prod: z.string().trim().max(1000).optional(),
  cant_stock: z.coerce.number().int().nonnegative().optional(),
  imagen: z.string().trim().optional(),
  id_tipoprod: z.coerce.number().int().positive(),
  activo: z.boolean().optional(),
});

export const updateUserSchema = z.object({
  user_usuario: z.string().trim().min(1).max(50).optional(),
  contraseña: z.string().trim().min(6).max(255).optional(),
  email_usuario: z.string().trim().email().max(100).optional(),
  tel_usuario: z.coerce.number().int().positive().optional(),
  direccion_usuario: z.string().trim().min(1).max(255).optional(),
  nombre_usuario: z.string().trim().min(1).max(100).optional(),
  apellido_usuario: z.string().trim().min(1).max(100).optional(),
}).refine(value => Object.keys(value).length > 0, 'Debe enviar al menos un campo');

export const updateProductSchema = z.object({
  nombre_prod: z.string().trim().min(1).optional(),
  precio: z.coerce.number().positive().optional(),
  desc_prod: z.string().trim().max(1000).optional(),
  cant_stock: z.coerce.number().int().nonnegative().optional(),
  imagen: z.string().trim().optional(),
  id_tipoprod: z.coerce.number().int().positive().optional(),
  activo: z.boolean().optional(),
}).refine(value => Object.keys(value).length > 0, 'Debe enviar al menos un campo');

export const addOrderSchema = z.object({
  id_usuario: z.coerce.number().int().positive(),
  productos: z.array(cartItemSchema).min(1, 'Debe indicar al menos un producto'),
  estado_pedido: z.literal('pendiente').optional(),
});
