import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CUPO_POR_DIA } from '../comun/reglas.js';
import type { Reloj } from '../comun/reloj.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { ReservasService } from './reservas.service.js';

// 14 de diciembre a las 09:00 en Santiago (UTC−3): todas las horas del 15 están en el futuro.
const reloj = { ahora: () => new Date('2026-12-14T12:00:00Z') } as Reloj;
const DOCTOR = '00000000-0000-4000-8000-000000000001';

const datos = {
  fecha: '2026-12-15',
  hora: 15,
  doctorId: DOCTOR,
  nombreDueno: 'Dueño',
  nombreMascota: 'Mascota',
  especie: 'PERRO',
  sexo: 'MACHO',
  edadAnios: 1,
  edadMeses: 0,
  abono: 0,
} as Parameters<ReservasService['crear']>[0];

/** Prisma falso: `ocupadasDia` reservas activas en el día y `ocupadasHora` en la hora pedida. */
function servicio(ocupadasDia: number, ocupadasHora: number) {
  const create = vi.fn().mockResolvedValue({ id: 'nueva' });
  const tx = {
    jornada: {
      findUnique: vi.fn().mockResolvedValue({ id: 'j1', doctores: [{ doctor: { id: DOCTOR, activo: true } }] }),
    },
    $queryRaw: vi.fn().mockResolvedValue([]),
    reserva: {
      count: vi.fn(({ where }: { where: { hora?: number } }) => Promise.resolve(where.hora === undefined ? ocupadasDia : ocupadasHora)),
      create,
    },
  };
  const prisma = { $transaction: (fn: (t: typeof tx) => unknown) => fn(tx) } as unknown as PrismaService;
  return { svc: new ReservasService(prisma, reloj), create };
}

describe('ReservasService.agenda: totales del día', () => {
  it('suma los abonos y cuenta las reservas activas del día, también por especie', async () => {
    const reserva = (hora: number, abono: number, especie = 'PERRO') => ({ id: `${hora}-${abono}`, hora, abono, especie });
    const prisma = {
      jornada: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'j1',
          fecha: new Date('2026-12-15T00:00:00Z'),
          sede: { id: 's1', nombre: 'Sede', direccion: 'Dir', activa: true },
          doctores: [],
          reservas: [reserva(10, 15000), reserva(10, 0, 'GATO'), reserva(15, 20000)],
        }),
      },
    } as unknown as PrismaService;
    const agenda = await new ReservasService(prisma, reloj).agenda('2026-12-15');
    expect(agenda.totalAbonos).toBe(35000);
    expect(agenda.ocupadasDia).toBe(3);
    expect(agenda.diaCompleto).toBe(false);
    expect(agenda.perros).toBe(2);
    expect(agenda.gatos).toBe(1);
  });
});

describe('ReservasService.crear: cupo diario', () => {
  it(`acepta la reserva ${CUPO_POR_DIA} del día si la hora tiene cupo`, async () => {
    const { svc, create } = servicio(CUPO_POR_DIA - 1, 0);
    await expect(svc.crear(datos)).resolves.toEqual({ id: 'nueva' });
    expect(create).toHaveBeenCalledOnce();
  });

  it(`rechaza la reserva ${CUPO_POR_DIA + 1} del día aunque la hora tenga cupo`, async () => {
    const { svc, create } = servicio(CUPO_POR_DIA, 0);
    await expect(svc.crear(datos)).rejects.toThrow(
      new ConflictException(`El día ya tiene ${CUPO_POR_DIA} reservas (cupo diario completo)`),
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('sigue rechazando la 5.ª reserva de una hora aunque el día tenga cupo', async () => {
    const { svc, create } = servicio(10, 4);
    await expect(svc.crear(datos)).rejects.toThrow('La hora 15:00 ya tiene 4 reservas');
    expect(create).not.toHaveBeenCalled();
  });
});
