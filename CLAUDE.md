@AGENTS.md

# patitas-api — Backend

API de la herramienta de reservas. Las reglas del negocio están en `../CLAUDE.md`; este archivo cubre solo lo técnico del backend. `AGENTS.md` (importado arriba) lo generó la CLI de Nest y trae notas de la versión.

## Stack

- NestJS 12 + TypeScript, **ESM** (imports relativos terminan en `.js`)
- Vitest para pruebas unitarias y e2e de la API (no Jest)
- oxlint + Prettier
- Prisma ORM 7 (`prisma.config.ts`, cliente generado en `src/generated/prisma`, adaptador `@prisma/adapter-pg`) + PostgreSQL en **Neon** (proyecto `nameless-grass-63964332`, rama `production`; vínculo en `.neon`, servicios en `neon.ts`)
- Auth: `@nestjs/authentication` (JWT bearer, 8 h, sin refresh) + `@nestjs/authorization` (`RolPolicy`: `configurar` / `reservar`; toda ruta necesita `@Can`, `@Can.Anyone()` o `@Public()`) + clave interna entre servidores (`src/comun/clave-interna.ts`); el límite de intentos del login está en el WAF de Vercel
- Validación con zod (`@Body({ schema })`)

## Comandos

```
npm install
npm run start:dev               # servidor de desarrollo (http://localhost:3001)
npm run build                   # compilación
npm run lint                    # oxlint
npm test                        # pruebas unitarias (Vitest)
npm run test:e2e                # pruebas e2e de la API (Vitest)
```

Base de datos (Neon):

```
neon login                      # una vez por equipo
neon env pull                   # escribe DATABASE_URL (pooled, app) y DATABASE_URL_UNPOOLED (directa, CLI de Prisma) en .env
npx prisma migrate deploy       # aplica migraciones existentes
npx prisma migrate dev          # crea migraciones nuevas (mejor en una rama de Neon: neon checkout dev-x --create)
npx prisma generate             # regenera el cliente
npx prisma db seed              # crea/actualiza los usuarios iniciales (claves SEED_* del .env)
```

Endpoints de sesión: `POST /auth/login` (público) y `GET /auth/me`.

Despliegue en Vercel, protección de la API (clave interna + WAF) y recuperación ante problemas: ver `docs/despliegue-vercel.md`.

- **Puerto:** `PORT=3001` en `.env` (Next usa 3000).
- **Telemetría:** la plantilla de Nest incluye `ObserveModule` (NestJS Observe) en `src/app.module.ts`. No envía nada mientras no exista `OBSERVE_APP_KEY`. **No vincularlo ni configurarlo sin decisión del usuario**: enviaría datos (incluidos posibles datos de pacientes) a un servicio externo.

## Reglas técnicas

- **Toda** regla del negocio se valida aquí, no solo en la web:
  - hora dentro de 10:00–21:00 y exacta;
  - máximo 4 reservas por hora en la jornada;
  - máximo 30 reservas por día (`CUPO_POR_DIA` en `src/comun/reglas.ts`);
  - no reservar ni mover a una hora que ya pasó;
  - una sola jornada por fecha.
- El control de cupo se hace **dentro de una transacción** (o con bloqueo/restricción en la base) para que dos solicitudes simultáneas no generen una 5.ª reserva por hora ni una 31.ª por día.
- Fechas guardadas en UTC; cálculos de "hora pasada" y de día en `America/Santiago` (considerar cambio de horario de Chile).
- Montos como enteros (CLP), nunca decimales.
- Roles validados en **cada endpoint** con guards: configuración (sedes, doctores, usuarios) solo `SUPERUSUARIO`.
- No registrar nombres de pacientes ni datos personales en logs.

## Entorno de pruebas

- Base de datos PostgreSQL **separada** para pruebas, reiniciada con seed antes de cada ejecución.
- Seed con usuarios de prueba: un superusuario y una administradora (credenciales solo de prueba, en el archivo de seed / `.env.example`, nunca reales).
- **Reloj controlable solo en entorno de pruebas**: un servicio de reloj inyectable que permita fijar la hora actual, para probar "hora pasada" sin esperar. Nunca activo en producción.
