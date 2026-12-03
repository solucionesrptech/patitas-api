import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { esNoEncontrado, esViolacionUnica } from '../prisma/errores.js';
import type { CrearDoctor, EditarDoctor } from './catalogos.schemas.js';

const campos = { id: true, nombre: true, activo: true } as const;

@Injectable()
export class DoctoresService {
  constructor(private readonly prisma: PrismaService) {}

  listar(soloActivos: boolean) {
    return this.prisma.doctor.findMany({
      where: soloActivos ? { activo: true } : undefined,
      select: campos,
      orderBy: [{ activo: 'desc' }, { nombre: 'asc' }],
    });
  }

  async crear(datos: CrearDoctor) {
    try {
      return await this.prisma.doctor.create({ data: datos, select: campos });
    } catch (error) {
      if (esViolacionUnica(error)) throw new ConflictException('Ya existe un doctor con ese nombre');
      throw error;
    }
  }

  async editar(id: string, datos: EditarDoctor) {
    try {
      return await this.prisma.doctor.update({ where: { id }, data: datos, select: campos });
    } catch (error) {
      if (esViolacionUnica(error)) throw new ConflictException('Ya existe un doctor con ese nombre');
      if (esNoEncontrado(error)) throw new NotFoundException('El doctor no existe');
      throw error;
    }
  }
}
