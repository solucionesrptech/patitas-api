import { Prisma } from '../generated/prisma/client.js';

/** true si el error es una violación de restricción única (P2002). */
export function esViolacionUnica(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

/** true si el registro a actualizar no existe (P2025). */
export function esNoEncontrado(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025';
}
