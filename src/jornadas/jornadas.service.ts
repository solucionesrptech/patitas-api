import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { aFechaDb, deFechaDb, diasEntre, fechaSantiago } from '../comun/fechas.js';
import { Reloj } from '../comun/reloj.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { GuardarJornada, Rango } from './jornadas.schemas.js';

const seleccion = {
  id: true,
  fecha: true,
  sede: { select: { id: true, nombre: true, direccion: true, activa: true } },
  doctores: { select: { doctor: { select: { id: true, nombre: true, activo: true } } } },
  _count: { select: { reservas: { where: { estado: 'ACTIVA' } } } },
} as const;

type JornadaDb = {
  id: string;
  fecha: Date;
  sede: { id: string; nombre: string; direccion: string; activa: boolean };
  doctores: { doctor: { id: string; nombre: string; activo: boolean } }[];
  _count: { reservas: number };
};

/** Forma pública: fecha como 'YYYY-MM-DD' y doctores ordenados por nombre. */
function aRespuesta(j: JornadaDb) {
  return {
    id: j.id,
    fecha: deFechaDb(j.fecha),
    sede: j.sede,
    doctores: j.doctores.map((d) => d.doctor).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    reservasActivas: j._count.reservas,
  };
}

const RANGO_MAXIMO_DIAS = 400;

@Injectable()
export class JornadasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reloj: Reloj,
  ) {}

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

      // No se puede sacar de la jornada a un doctor que ya tiene reservas activas ese día.
      const conReservas = await tx.reserva.findMany({
        where: { jornada: { fecha: fechaDb }, estado: 'ACTIVA', doctorId: { notIn: doctorIds } },
        select: { doctor: { select: { nombre: true } } },
        distinct: ['doctorId'],
      });
      if (conReservas.length > 0) {
        const nombres = conReservas.map((r) => r.doctor.nombre).join(', ');
        throw new ConflictException(`No se puede quitar a ${nombres}: tiene reservas activas en esta jornada`);
      }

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

  /** Quita la jornada de una fecha. Bloqueado si tiene reservas activas; las canceladas se borran con ella. */
  async quitar(fecha: string) {
    this.exigirHoyOFuturo(fecha);
    await this.prisma.$transaction(async (tx) => {
      const jornada = await tx.jornada.findUnique({ where: { fecha: aFechaDb(fecha) }, select: { id: true } });
      if (!jornada) throw new NotFoundException('No hay jornada en esa fecha');
      await tx.$queryRaw`SELECT id FROM jornadas WHERE id = ${jornada.id}::uuid FOR UPDATE`;
      const activas = await tx.reserva.count({ where: { jornadaId: jornada.id, estado: 'ACTIVA' } });
      if (activas > 0) {
        throw new ConflictException(
          `La jornada tiene ${activas} ${activas === 1 ? 'reserva activa' : 'reservas activas'}: cancélalas antes de quitarla`,
        );
      }
      await tx.reserva.deleteMany({ where: { jornadaId: jornada.id } });
      await tx.jornada.delete({ where: { id: jornada.id } });
    });
  }

  private exigirHoyOFuturo(fecha: string) {
    if (fecha < fechaSantiago(this.reloj.ahora())) throw new BadRequestException('No se puede modificar una jornada de un día que ya pasó');
  }
}
