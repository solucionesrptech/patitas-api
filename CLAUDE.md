@AGENTS.md

# patitas-api — Backend

API de la herramienta de reservas. Las reglas del negocio están en `../CLAUDE.md`; este archivo cubre solo lo técnico del backend. `AGENTS.md` (importado arriba) lo generó la CLI de Nest y trae notas de la versión.

## Stack

- NestJS 12 + TypeScript, **ESM** (imports relativos terminan en `.js`)
- Vitest para pruebas unitarias y e2e de la API (no Jest)
- oxlint + Prettier
- Prisma ORM + PostgreSQL (**pendiente de instalar**)

## Comandos

```
npm install
npm run start:dev               # servidor de desarrollo (PORT, 3000 por defecto)
npm run build                   # compilación
npm run lint                    # oxlint
npm test                        # pruebas unitarias (Vitest)
npm run test:e2e                # pruebas e2e de la API (Vitest)
```

Cuando se instale Prisma: `npx prisma migrate dev` y `npx prisma db seed`.

- **Puerto:** Next también usa 3000 por defecto. Levantar la API con `PORT=3001` (definirlo en `.env`).
- **Telemetría:** la plantilla de Nest incluye `ObserveModule` (NestJS Observe) en `src/app.module.ts`. No envía nada mientras no exista `OBSERVE_APP_KEY`. **No vincularlo ni configurarlo sin decisión del usuario**: enviaría datos (incluidos posibles datos de pacientes) a un servicio externo.

## Reglas técnicas

- **Toda** regla del negocio se valida aquí, no solo en la web:
  - hora dentro de 10:00–21:00 y exacta;
  - máximo 4 reservas por hora en la jornada;
  - no reservar ni mover a una hora que ya pasó;
  - una sola jornada por fecha.
- El control de cupo se hace **dentro de una transacción** (o con bloqueo/restricción en la base) para que dos solicitudes simultáneas no generen una 5.ª reserva.
- Fechas guardadas en UTC; cálculos de "hora pasada" y de día en `America/Santiago` (considerar cambio de horario de Chile).
- Montos como enteros (CLP), nunca decimales.
- Roles validados en **cada endpoint** con guards: configuración (sedes, doctores, usuarios) solo `SUPERUSUARIO`.
- No registrar nombres de pacientes ni datos personales en logs.

## Entorno de pruebas

- Base de datos PostgreSQL **separada** para pruebas, reiniciada con seed antes de cada ejecución.
- Seed con usuarios de prueba: un superusuario y una administradora (credenciales solo de prueba, en el archivo de seed / `.env.example`, nunca reales).
- **Reloj controlable solo en entorno de pruebas**: un servicio de reloj inyectable que permita fijar la hora actual, para probar "hora pasada" sin esperar. Nunca activo en producción.
