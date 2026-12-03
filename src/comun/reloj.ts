import { Global, Injectable, Module } from '@nestjs/common';

/**
 * Fuente única de "ahora". Las pruebas unitarias la reemplazan con
 * `.overrideProvider(Reloj).useValue({ ahora: () => fecha })` para simular horas pasadas.
 */
@Injectable()
export class Reloj {
  ahora(): Date {
    return new Date();
  }
}

@Global()
@Module({ providers: [Reloj], exports: [Reloj] })
export class ComunModule {}
