import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication';
import { UsuariosRepository } from './usuarios.repository.js';
import type { UsuarioSesion } from './usuario-sesion.js';

/** Autentica `Authorization: Bearer <token>` y recarga el usuario (y su rol) en cada solicitud. */
@Injectable()
export class JwtAuth extends JwtBearerProvider<UsuarioSesion> {
  constructor(
    private readonly usuarios: UsuariosRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 1 });
  }

  validate({ sub }: JwtClaims) {
    return sub ? this.usuarios.findActivoById(sub) : null;
  }
}
