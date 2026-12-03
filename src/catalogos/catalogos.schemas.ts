import { z } from 'zod';

const texto = (max: number, campo: string, obligatorio = 'obligatorio') =>
  z
    .string({ error: `${campo} es ${obligatorio}` })
    .trim()
    .min(1, `${campo} es ${obligatorio}`)
    .max(max, `${campo} admite hasta ${max} caracteres`);

export const idSchema = z.uuid({ error: 'Identificador inválido' });

export const crearSedeSchema = z.object({
  nombre: texto(80, 'El nombre'),
  direccion: texto(200, 'La dirección', 'obligatoria'),
});
export type CrearSede = z.infer<typeof crearSedeSchema>;

export const editarSedeSchema = z
  .object({
    nombre: texto(80, 'El nombre').optional(),
    direccion: texto(200, 'La dirección', 'obligatoria').optional(),
    activa: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'No hay cambios');
export type EditarSede = z.infer<typeof editarSedeSchema>;

export const crearDoctorSchema = z.object({
  nombre: texto(100, 'El nombre'),
});
export type CrearDoctor = z.infer<typeof crearDoctorSchema>;

export const editarDoctorSchema = z
  .object({
    nombre: texto(100, 'El nombre').optional(),
    activo: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'No hay cambios');
export type EditarDoctor = z.infer<typeof editarDoctorSchema>;
