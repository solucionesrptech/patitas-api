import 'dotenv/config'; // .env local (rama qa): JWT_SECRET y DATABASE_URL
import { Test, type TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

// Arranque de la API en modo local (sin clave interna): la app levanta con su configuración real,
// la ruta pública responde y las demás siguen exigiendo JWT. Solo lectura.
describe('Arranque de la API (e2e)', () => {
  let app: INestApplication<App>;
  const anterior = process.env.API_CLAVE_INTERNA;

  beforeAll(async () => {
    delete process.env.API_CLAVE_INTERNA;
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (anterior !== undefined) process.env.API_CLAVE_INTERNA = anterior;
  });

  it('GET / (pública) responde 200', () => {
    return request(app.getHttpServer()).get('/').expect(200).expect('Hello World!');
  });

  it('las rutas de datos exigen sesión (401 sin token)', async () => {
    for (const ruta of ['/auth/me', '/sedes', '/doctores', '/jornadas/2041-01-01/agenda']) {
      await request(app.getHttpServer()).get(ruta).expect(401);
    }
  });
});
