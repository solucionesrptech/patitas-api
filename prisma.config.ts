// Configuración de Prisma 7 (CLI: migraciones, seed, studio).
// Usa la conexión DIRECTA de Neon (DATABASE_URL_UNPOOLED): las migraciones no deben pasar por el pooler.
// La app (PrismaService) usa DATABASE_URL, la conexión con pooling.
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: process.env['DATABASE_URL_UNPOOLED'] ?? process.env['DATABASE_URL'],
  },
});
