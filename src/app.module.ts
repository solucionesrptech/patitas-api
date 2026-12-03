import { Module, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { CatalogosModule } from './catalogos/catalogos.module.js';
import { JornadasModule } from './jornadas/jornadas.module.js';
import { ReservasModule } from './reservas/reservas.module.js';
import { claveInternaMiddleware } from './comun/clave-interna.js';
import { ComunModule } from './comun/reloj.js';
import { PrismaModule } from './prisma/prisma.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error('Falta JWT_SECRET en .env');

@Module({
  imports: [
    // Plantilla de Nest: no envía telemetría mientras no exista OBSERVE_APP_KEY.
    // No vincular sin decisión del usuario (ver CLAUDE.md).
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'patitas-api',
    }),
    // Autenticación antes que autorización: los guards globales corren en este orden.
    AuthenticationModule.forRoot({
      accessToken: { key: jwtSecret, ttl: '8h' }, // una jornada de trabajo; sin refresh token
      refreshToken: false,
    }),
    AuthorizationModule.forRoot(),
    PrismaModule,
    ComunModule,
    AuthModule,
    CatalogosModule,
    JornadasModule,
    ReservasModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  // Antes que guards y rutas: sin la clave interna no se llega ni al login (ver comun/clave-interna.ts).
  // El límite de intentos del login vive en el WAF de Vercel (docs/despliegue-vercel.md).
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(claveInternaMiddleware).forRoutes('{*ruta}');
  }
}
