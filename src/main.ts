import 'dotenv/config';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  await app.listen(process.env.PORT ?? 3001);
}
// Sin await de nivel superior: en Vercel la carga del módulo no debe quedar esperando a listen().
bootstrap().catch((e: unknown) => {
  console.error('No se pudo iniciar la API', e);
  process.exit(1);
});
