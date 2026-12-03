import { z } from 'zod';
import { HORA_MAX, HORA_MIN } from '../comun/reglas.js';
import { fechaSchema } from '../jornadas/jornadas.schemas.js';

const texto = (max: number, campo: string) =>
  z
    .string({ error: `${campo} es obligatorio` })
    .trim()
    .min(1, `${campo} es obligatorio`)
    .max(max, `${campo} admite hasta ${max} caracteres`);

const entero = (min: number, max: number, mensaje: string) =>
  z.number({ error: mensaje }).int(mensaje).min(min, mensaje).max(max, mensaje);

export const crearReservaSchema = z.object({
  fecha: fechaSchema,
  hora: entero(HORA_MIN, HORA_MAX, `La hora debe ser exacta, entre ${HORA_MIN}:00 y ${HORA_MAX}:00`),
  doctorId: z.uuid({ error: 'Elige un doctor' }),
  nombreDueno: texto(100, 'El nombre del dueño'),
  nombreMascota: texto(60, 'El nombre de la mascota'),
  especie: z.enum(['PERRO', 'GATO'], { error: 'Elige perro o gato' }),
  sexo: z.enum(['MACHO', 'HEMBRA'], { error: 'Elige macho o hembra' }),
  edadAnios: entero(0, 30, 'Los años de edad deben estar entre 0 y 30'),
  edadMeses: entero(0, 11, 'Los meses de edad deben estar entre 0 y 11'),
  abono: entero(0, 10_000_000, 'El abono debe ser un monto entero de 0 o más pesos'),
});
export type CrearReserva = z.infer<typeof crearReservaSchema>;
