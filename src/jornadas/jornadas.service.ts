import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { aFechaDb, deFechaDb, diasEntre, fechaSantiago } from '../comun/fechas.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { GuardarJornada, Rango } from './jornadas.schemas.js';

const seleccion = {
  id: true,
  fecha: true,
  sede: { select: { id: true, nombre: true, direccion: true, activa: true } },
  doctores: { select: { doctor: { select: { id: true, nombre: true, activo: true } } } },
} as const;

type JornadaDb = {
  id: string;
  fecha: Date;
  sede: { id: string; nombre: string; direccion: string; activa: boolean };
  doctores: { doctor: { id: string; nombre: string; activo: boolean } }[];
};

/** Forma pública: fecha como 'YYYY-MM-DD' y doctores ordenados por nombre. */
function aRespuesta(j: JornadaDb) {
  return {
    id: j.id,
    fecha: deFechaDb(j.fecha),
    sede: j.sede,
    doctores: j.doctores.map((d) => d.doctor).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  };
}

const RANGO_MAXIMO_DIAS = 400;

@Injectable()
export class JornadasService {
  constructor(private readonly prisma: PrismaService) {}

  async listar({ desde, hasta }: Rango) {
    const dias = diasEntre(desde, hasta);
    if (dias < 0) throw new BadRequestException('"desde" debe ser anterior o igual a "hasta"');
    if (dias > RANGO_MAXIMO_DIAS) throw new BadRequestException(`El rango no puede superar ${RANGO_MAXIMO_DIAS} días`);
    const jornadas = await this.prisma.jornada.findMany({
      where: { fecha: { gte: aFechaDb(desde), lte: aFechaDb(hasta) } },
      select: seleccion,
      orderBy: { fecha: 'asc' },
    });
    return jornadas.map(aRespuesta);
  }

  /** Crea o reemplaza la jornada de una fecha (sede + doctores del día). */
  async guardar(fecha: string, { sedeId, doctorIds }: GuardarJornada) {
    this.exigirHoyOFuturo(fecha);

    return this.prisma.$transaction(async (tx) => {
      const sede = await tx.sede.findUnique({ where: { id: sedeId }, select: { activa: true } });
      if (!sede) throw new BadRequestException('La sede no existe');
      if (!sede.activa) throw new BadRequestException('La sede está desactivada');

      const doctores = await tx.doctor.findMany({ where: { id: { in: doctorIds } }, select: { id: true, activo: true } });
      if (doctores.length !== doctorIds.length) throw new BadRequestException('Uno de los doctores no existe');
      if (doctores.some((d) => !d.activo)) throw new BadRequestException('Uno de los doctores está desactivado');

      const fechaDb = aFechaDb(fecha);
      const jornada = await tx.jornada.upsert({
        where: { fecha: fechaDb },
        create: { fecha: fechaDb, sedeId },
        update: { sedeId },
        select: { id: true },
      });
      await tx.jornadaDoctor.deleteMany({ where: { jornadaId: jornada.id } });
      await tx.jornadaDoctor.createMany({ data: doctorIds.map((doctorId) => ({ jornadaId: jornada.id, doctorId })) });

      return aRespuesta(await tx.jornada.findUniqueOrThrow({ where: { id: jornada.id }, select: seleccion }));
    });
  }

  /** Quita la jornada de una fecha. (Fase 3: bloquear si tiene reservas activas.) */
  async quitar(fecha: string) {
    this.exigirHoyOFuturo(fecha);
    const { count } = await this.prisma.jornada.deleteMany({ where: { fecha: aFechaDb(fecha) } });
    if (count === 0) throw new NotFoundException('No hay jornada en esa fecha');
  }

  private exigirHoyOFuturo(fecha: string) {
    if (fecha < fechaSantiago()) throw new BadRequestException('No se puede modificar una jornada de un día que ya pasó');
  }
}
