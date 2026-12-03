import { z } from 'zod';

export const fechaSchema = z.iso.date({ error: 'Fecha inválida (formato AAAA-MM-DD)' });

export const rangoSchema = z.object({
  desde: fechaSchema,
  hasta: fechaSchema,
});
export type Rango = z.infer<typeof rangoSchema>;

export const guardarJornadaSchema = z.object({
  sedeId: z.uuid({ error: 'Elige una sede' }),
  doctorIds: z
    .array(z.uuid({ error: 'Doctor inválido' }), { error: 'Elige al menos un doctor' })
    .min(1, 'Elige al menos un doctor')
    .max(30, 'Demasiados doctores')
    .refine((ids) => new Set(ids).size === ids.length, 'Hay doctores repetidos'),
});
export type GuardarJornada = z.infer<typeof guardarJornadaSchema>;
