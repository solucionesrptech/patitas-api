import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { esNoEncontrado, esViolacionUnica } from '../prisma/errores.js';
import type { CrearSede, EditarSede } from './catalogos.schemas.js';

const campos = { id: true, nombre: true, direccion: true, activa: true } as const;

@Injectable()
export class SedesService {
  constructor(private readonly prisma: PrismaService) {}

  listar(soloActivas: boolean) {
    return this.prisma.sede.findMany({
      where: soloActivas ? { activa: true } : undefined,
      select: campos,
      orderBy: [{ activa: 'desc' }, { nombre: 'asc' }],
    });
  }

  async crear(datos: CrearSede) {
    try {
      return await this.prisma.sede.create({ data: datos, select: campos });
    } catch (error) {
      if (esViolacionUnica(error)) throw new ConflictException('Ya existe una sede con ese nombre');
      throw error;
    }
  }

  async editar(id: string, datos: EditarSede) {
    try {
      return await this.prisma.sede.update({ where: { id }, data: datos, select: campos });
    } catch (error) {
      if (esViolacionUnica(error)) throw new ConflictException('Ya existe una sede con ese nombre');
      if (esNoEncontrado(error)) throw new NotFoundException('La sede no existe');
      throw error;
    }
  }
}
