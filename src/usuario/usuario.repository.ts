import bcrypt from 'bcrypt';
import { Repository } from '../shared/repository.js';
import { getEntityManager } from '../shared/db/orm.js';
import { Usuario } from '../models/usuario.model.js';
import { Pedido } from '../models/pedido.model.js';

export class UsuarioRepository implements Repository<Usuario> {
  public async findAll(page = 1, limit = 10): Promise<Usuario[]> {
    return getEntityManager().find(Usuario, {}, {
      orderBy: { apellido_usuario: 'ASC' },
      limit,
      offset: (page - 1) * limit,
    });
  }

  public async count(): Promise<number> {
    return getEntityManager().count(Usuario, {});
  }

  public async findOne(item: { id: string }): Promise<Usuario | undefined> {
    return (await getEntityManager().findOne(Usuario, {
      id_usuario: Number.parseInt(item.id),
    })) ?? undefined;
  }

  public async findOneByEmail(email_usuario: string): Promise<Usuario | undefined> {
    return (await getEntityManager().findOne(Usuario, {
      email_usuario: email_usuario.trim(),
    })) ?? undefined;
  }

  public async findOneByUser(user_usuario: string): Promise<Usuario | undefined> {
    return (await getEntityManager().findOne(Usuario, {
      user_usuario: user_usuario.trim(),
    })) ?? undefined;
  }

  public async add(item: Usuario): Promise<Usuario> {
    const em = getEntityManager();
    const existenteUser = await em.findOne(Usuario, {
      user_usuario: item.user_usuario.trim(),
    });
    if (existenteUser) throw new Error('Ya existe un usuario con ese nombre de usuario');

    const existenteEmail = await em.findOne(Usuario, {
      email_usuario: item.email_usuario.trim(),
    });
    if (existenteEmail) throw new Error('Ya existe un usuario con ese email');

    const usuario = em.create(Usuario, {
      user_usuario: item.user_usuario.trim(),
      contraseña: await bcrypt.hash(item.contraseña, 10),
      email_usuario: item.email_usuario.trim(),
      tel_usuario: item.tel_usuario,
      direccion_usuario: item.direccion_usuario,
      nombre_usuario: item.nombre_usuario,
      apellido_usuario: item.apellido_usuario,
      tipo_usuario: 2,
    });
    await em.persistAndFlush(usuario);
    return usuario;
  }

  public async update(id: string, item: Partial<Usuario>): Promise<Usuario | undefined> {
    const usuarioId = Number.parseInt(id);
    const em = getEntityManager();
    const usuario = await em.findOne(Usuario, { id_usuario: usuarioId });
    if (!usuario) throw new Error('Usuario no encontrado');

    if (item.user_usuario && item.user_usuario.trim() !== usuario.user_usuario) {
      const existente = await em.findOne(Usuario, { user_usuario: item.user_usuario.trim() });
      if (existente && existente.id_usuario !== usuarioId) {
        throw new Error('Ya existe un usuario con ese nombre de usuario');
      }
      usuario.user_usuario = item.user_usuario.trim();
    }

    if (item.email_usuario && item.email_usuario.trim() !== usuario.email_usuario) {
      const existente = await em.findOne(Usuario, { email_usuario: item.email_usuario.trim() });
      if (existente && existente.id_usuario !== usuarioId) {
        throw new Error('Ya existe un usuario con ese email');
      }
      usuario.email_usuario = item.email_usuario.trim();
    }

    if (typeof item.contraseña === 'string' && item.contraseña.trim() !== '') {
      usuario.contraseña = await bcrypt.hash(item.contraseña, 10);
    }
    if (item.tel_usuario !== undefined) usuario.tel_usuario = item.tel_usuario;
    if (item.direccion_usuario !== undefined) usuario.direccion_usuario = item.direccion_usuario;
    if (item.nombre_usuario !== undefined) usuario.nombre_usuario = item.nombre_usuario;
    if (item.apellido_usuario !== undefined) usuario.apellido_usuario = item.apellido_usuario;
    if (item.tipo_usuario !== undefined) usuario.tipo_usuario = item.tipo_usuario;

    await em.flush();
    return usuario;
  }

  public async delete(item: { id: string }): Promise<Usuario | undefined> {
    const em = getEntityManager();
    const usuario = await em.findOne(Usuario, { id_usuario: Number.parseInt(item.id) });
    if (!usuario) return undefined;

    const pedidosAsociados = await em.count(Pedido, {
      usuario: { id_usuario: usuario.id_usuario },
    });
    if (pedidosAsociados > 0) {
      throw new Error('No se puede eliminar el usuario porque tiene pedidos asociados.');
    }

    await em.removeAndFlush(usuario);
    return usuario;
  }
}
