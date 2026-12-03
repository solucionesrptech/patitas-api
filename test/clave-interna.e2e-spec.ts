import 'dotenv/config'; // .env local (rama qa): JWT_SECRET y DATABASE_URL
import { randomBytes } from 'node:crypto';
import { Test } from '@nestjs/testing';
import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { CABECERA_CLAVE } from './../src/comun/clave-interna.js';

// Simula producción en Vercel: con API_CLAVE_INTERNA, toda ruta exige la cabecera.
// Solo lee de la base (login con una cuenta ficticia que no existe): no modifica datos.
describe('Clave interna entre servidores (e2e)', () => {
  const clave = randomBytes(32).toString('base64url');
  const anterior = process.env.API_CLAVE_INTERNA;
  let app: INestApplication<App>;

  beforeAll(async () => {
    process.env.API_CLAVE_INTERNA = clave;
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = modulo.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (anterior === undefined) delete process.env.API_CLAVE_INTERNA;
    else process.env.API_CLAVE_INTERNA = anterior;
  });

  const rutas: [string, string][] = [
    ['get', '/'],
    ['post', '/auth/login'],
    ['get', '/auth/me'],
    ['get', '/sedes'],
    ['get', '/doctores'],
    ['get', '/jornadas?desde=2041-01-01&hasta=2041-01-31'],
    ['get', '/jornadas/2041-01-01/agenda'],
    ['post', '/reservas'],
    ['get', '/no-existe'],
  ];

  it.each(rutas)('%s %s sin la clave → 403', async (metodo, ruta) => {
    const res = await (request(app.getHttpServer()) as never as Record<string, (r: string) => request.Test>)
      [metodo](ruta)
      .send({});
    expect(res.status).toBe(403);
    expect(res.body).toEqual({ statusCode: 403, message: 'Acceso no permitido' });
  });

  it('con una clave equivocada → 403', async () => {
    const res = await request(app.getHttpServer()).get('/').set(CABECERA_CLAVE, `${clave}x`);
    expect(res.status).toBe(403);
  });

  it('con la clave, las validaciones de JWT siguen activas (401 sin token)', async () => {
    await request(app.getHttpServer()).get('/auth/me').set(CABECERA_CLAVE, clave).expect(401);
    await request(app.getHttpServer()).get('/sedes').set(CABECERA_CLAVE, clave).expect(401);
  });

  it('con la clave, un login con cuenta ficticia responde 401', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .set(CABECERA_CLAVE, clave)
      .send({ usuario: 'qa-ficticio-no-existe', password: 'clave-ficticia-123' })
      .expect(401);
  });
});
