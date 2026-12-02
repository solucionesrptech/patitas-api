import { Policy } from '@nestjs/authorization';
import type { UsuarioSesion } from './usuario-sesion.js';

/** Permisos por rol. Ver tabla de roles en ../CLAUDE.md. */
@Policy()
export class RolPolicy {
  /** Configuración: usuarios, sedes y doctores. */
  configurar(user: UsuarioSesion | null) {
    return user?.rol === 'SUPERUSUARIO';
  }

  /** Jornadas y reservas. */
  reservar(user: UsuarioSesion | null) {
    return user?.rol === 'SUPERUSUARIO' || user?.rol === 'ADMINISTRADORA';
  }
}
