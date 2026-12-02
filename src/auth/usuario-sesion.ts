import type { Rol } from '../generated/prisma/client.js';

/** Usuario autenticado tal como lo ve el resto de la API (sin hash de contraseña). */
export interface UsuarioSesion {
  id: string;
  nombre: string;
  usuario: string;
  rol: Rol;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: UsuarioSesion;
    refreshTokens: false;
  }
}
