import { createHash, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

/**
 * Clave interna entre servidores: solo el servidor de patitas-web conoce API_CLAVE_INTERNA
 * y la envía en esta cabecera. El navegador nunca la ve.
 * En Vercel el WAF ya rechaza las peticiones sin ella; este control es la segunda capa.
 */
export const CABECERA_CLAVE = 'x-patitas-clave';

/** Compara en tiempo constante (sobre los SHA-256, para no filtrar el largo de la clave). */
export function claveValida(recibida: string | undefined, esperada: string): boolean {
  if (!recibida) return false;
  const a = createHash('sha256').update(recibida).digest();
  const b = createHash('sha256').update(esperada).digest();
  return timingSafeEqual(a, b);
}

/**
 * Qué hacer con una petición según la configuración:
 * - Con API_CLAVE_INTERNA definida: exige la cabecera.
 * - Sin clave en Vercel: rechaza todo (falla cerrada: nunca queda la API abierta por olvido).
 * - Sin clave en local: deja pasar (desarrollo y pruebas).
 */
export function decidir(
  recibida: string | undefined,
  entorno: { clave?: string; enVercel: boolean },
): 'permitir' | 'rechazar' | 'sin-configurar' {
  if (entorno.clave) return claveValida(recibida, entorno.clave) ? 'permitir' : 'rechazar';
  return entorno.enVercel ? 'sin-configurar' : 'permitir';
}

export function claveInternaMiddleware(req: Request, res: Response, next: NextFunction) {
  const recibida = req.header(CABECERA_CLAVE);
  const resultado = decidir(recibida, {
    clave: process.env.API_CLAVE_INTERNA || undefined,
    enVercel: Boolean(process.env.VERCEL),
  });
  if (resultado === 'permitir') return next();
  if (resultado === 'sin-configurar') {
    res.status(503).json({ statusCode: 503, message: 'Servicio no disponible' });
    return;
  }
  res.status(403).json({ statusCode: 403, message: 'Acceso no permitido' });
}
