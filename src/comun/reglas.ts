import { fechaSantiago, horaSantiago } from './fechas.js';

/** Horas reservables: cada una hora, de 10:00 a 21:00 (ver ../CLAUDE.md). */
export const HORAS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21] as const;
export const HORA_MIN = 10;
export const HORA_MAX = 21;
/** Máximo de reservas activas por hora en una jornada. */
export const CUPO_POR_HORA = 4;
/** Máximo de reservas activas por día (por jornada), sumando todas las horas. */
export const CUPO_POR_DIA = 30;

/**
 * Una hora ya pasó cuando su inicio (hh:00 en Santiago) es igual o anterior a ahora.
 * Ej.: a las 14:59 la hora 15:00 todavía se puede reservar; a las 15:00 ya no.
 */
export function horaPasada(fecha: string, hora: number, ahora: Date): boolean {
  const hoy = fechaSantiago(ahora);
  if (fecha !== hoy) return fecha < hoy;
  return hora <= horaSantiago(ahora);
}

export const etiquetaHora = (hora: number) => `${String(hora).padStart(2, '0')}:00`;
