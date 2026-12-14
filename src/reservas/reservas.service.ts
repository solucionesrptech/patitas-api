import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { aFechaDb, deFechaDb } from '../comun/fechas.js';
import { CUPO_POR_DIA, CUPO_POR_HORA, etiquetaHora, horaPasada, HORAS } from '../comun/reglas.js';
import { Reloj } from '../comun/reloj.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CrearReserva } from './reservas.schemas.js';

/** Campos públicos de una reserva (incluye datos personales: solo en el cuerpo, nunca en URLs ni logs). */
export const camposReserva = {
  id: true,
  hora: true,
  doctor: { select: { id: true, nombre: true } },
  nombreDueno: true,
  nombreMascota: true,
  especie: true,
  sexo: true,
  edadAnios: true,
  edadMeses: true,
  abono: true,
} as const;

@Injectable()
export class ReservasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reloj: Reloj,
  ) {}

  /** Agenda de un día: jornada (sede y doctores) y las 12 horas con su ocupación y reservas activas. */
  async agenda(fecha: string) {
    const jornada = await this.prisma.jornada.findUnique({
      where: { fecha: aFechaDb(fecha) },
      select: {
        id: true,
        fecha: true,
        sede: { select: { id: true, nombre: true, direccion: true, activa: true } },
        doctores: { select: { doctor: { select: { id: true, nombre: true, activo: true } } } },
        reservas: { where: { estado: 'ACTIVA' }, select: camposReserva, orderBy: [{ hora: 'asc' }, { creadoEn: 'asc' }] },
      },
    });
    if (!jornada) throw new NotFoundException('No hay jornada en esa fecha');

    const ahora = this.reloj.ahora();
    return {
      id: jornada.id,
      fecha: deFechaDb(jornada.fecha),
      sede: jornada.sede,
      doctores: jornada.doctores.map((d) => d.doctor).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
      cupoPorHora: CUPO_POR_HORA,
      cupoPorDia: CUPO_POR_DIA,
      ocupadasDia: jornada.reservas.length,
      diaCompleto: jornada.reservas.length >= CUPO_POR_DIA,
      /** Suma de abonos (CLP, entero) de las reservas activas del día. */
      totalAbonos: jornada.reservas.reduce((suma, r) => suma + r.abono, 0),
      /** Cantidad de reservas activas del día por especie. */
      perros: jornada.reservas.filter((r) => r.especie === 'PERRO').length,
      gatos: jornada.reservas.filter((r) => r.especie === 'GATO').length,
      horas: HORAS.map((hora) => {
        const reservas = jornada.reservas.filter((r) => r.hora === hora);
        return { hora, ocupadas: reservas.length, pasada: horaPasada(fecha, hora, ahora), reservas };
      }),
    };
  }

  async crear(datos: CrearReserva) {
    const { fecha, hora, doctorId, ...paciente } = datos;
    if (horaPasada(fecha, hora, this.reloj.ahora())) {
      throw new BadRequestException(`No se puede reservar en una hora que ya pasó (${etiquetaHora(hora)})`);
    }

    return this.prisma.$transaction(async (tx) => {
      const jornada = await tx.jornada.findUnique({
        where: { fecha: aFechaDb(fecha) },
        select: { id: true, doctores: { select: { doctor: { select: { id: true, activo: true } } } } },
      });
      if (!jornada) throw new BadRequestException('No hay jornada ese día');

      // Bloquea la jornada: las reservas simultáneas de la misma jornada se atienden de a una,
      // así el conteo de cupo no puede quedar desactualizado (nunca una 5.ª reserva por hora ni una 31.ª por día).
      await tx.$queryRaw`SELECT id FROM jornadas WHERE id = ${jornada.id}::uuid FOR UPDATE`;

      const doctor = jornada.doctores.find((d) => d.doctor.id === doctorId)?.doctor;
      if (!doctor) throw new BadRequestException('El doctor no está asignado a esta jornada');
      if (!doctor.activo) throw new BadRequestException('El doctor está desactivado');

      const ocupadasDia = await tx.reserva.count({ where: { jornadaId: jornada.id, estado: 'ACTIVA' } });
      if (ocupadasDia >= CUPO_POR_DIA) {
        throw new ConflictException(`El día ya tiene ${CUPO_POR_DIA} reservas (cupo diario completo)`);
      }

      const ocupadas = await tx.reserva.count({ where: { jornadaId: jornada.id, hora, estado: 'ACTIVA' } });
      if (ocupadas >= CUPO_POR_HORA) {
        throw new ConflictException(`La hora ${etiquetaHora(hora)} ya tiene ${CUPO_POR_HORA} reservas`);
      }

      return tx.reserva.create({
        data: { jornadaId: jornada.id, hora, doctorId, ...paciente },
        select: camposReserva,
      });
    });
  }
}
