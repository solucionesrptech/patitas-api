import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UsuarioSesion } from './usuario-sesion.js';

const camposPublicos = { id: true, nombre: true, usuario: true, rol: true } as const;

/** Único lugar que toca el hash de contraseña: el resto recibe UsuarioSesion. */
@Injectable()
export class UsuariosRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Usuario activo por id, o null. Se llama en cada solicitud autenticada. */
  findActivoById(id: string): Promise<UsuarioSesion | null> {
    return this.prisma.usuario.findFirst({ where: { id, activo: true }, select: camposPublicos });
  }

  async findCredenciales(usuario: string): Promise<{ user: UsuarioSesion; passwordHash: string } | null> {
    const found = await this.prisma.usuario.findFirst({
      where: { usuario, activo: true },
      select: { ...camposPublicos, passwordHash: true },
    });
    if (!found) return null;
    const { passwordHash, ...user } = found;
    return { user, passwordHash };
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.prisma.usuario.update({ where: { id }, data: { passwordHash } });
  }
}
