import { Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { UsuariosRepository } from './usuarios.repository.js';
import type { UsuarioSesion } from './usuario-sesion.js';

@Injectable()
export class CredencialesService {
  constructor(
    private readonly usuarios: UsuariosRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  /** El usuario, o null si el usuario o la contraseña no coinciden. */
  async verificar(usuario: string, password: string): Promise<UsuarioSesion | null> {
    const found = await this.usuarios.findCredenciales(usuario);
    // Sin usuario se verifica un hash ficticio: el tiempo de respuesta no revela qué usuarios existen.
    const valido = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valido || !found) return null;
    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.usuarios.updatePasswordHash(found.user.id, await this.passwordHasher.hash(password));
    }
    return found.user;
  }
}
