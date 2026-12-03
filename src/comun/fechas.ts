/** Zona horaria del negocio (ver ../CLAUDE.md). */
export const ZONA = 'America/Santiago';

const formatoFecha = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' });

/** Fecha local de Santiago como 'YYYY-MM-DD'. */
export function fechaSantiago(ahora: Date = new Date()): string {
  return formatoFecha.format(ahora);
}

/** 'YYYY-MM-DD' → Date a medianoche UTC (así guarda Prisma una columna DATE). */
export function aFechaDb(fecha: string): Date {
  return new Date(`${fecha}T00:00:00.000Z`);
}

/** Date de una columna DATE → 'YYYY-MM-DD'. */
export function deFechaDb(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

/** Días entre dos fechas 'YYYY-MM-DD' (hasta − desde). */
export function diasEntre(desde: string, hasta: string): number {
  return Math.round((aFechaDb(hasta).getTime() - aFechaDb(desde).getTime()) / 86_400_000);
}

const formatoHora = new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** Hora local de Santiago (0..23). */
export function horaSantiago(ahora: Date = new Date()): number {
  return Number(formatoHora.format(ahora).slice(0, 2));
}
