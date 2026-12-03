import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { RolPolicy } from '../auth/rol.policy.js';
import {
  crearDoctorSchema,
  editarDoctorSchema,
  idSchema,
  type CrearDoctor,
  type EditarDoctor,
} from './catalogos.schemas.js';
import { DoctoresService } from './doctores.service.js';

@Controller('doctores')
export class DoctoresController {
  constructor(private readonly doctores: DoctoresService) {}

  /** Lectura para ambos roles (el modal de reserva elige doctor). `?activos=true` filtra. */
  @Get()
  @Can(RolPolicy, 'reservar')
  listar(@Query('activos') activos?: string) {
    return this.doctores.listar(activos === 'true');
  }

  @Post()
  @Can(RolPolicy, 'configurar')
  crear(@Body({ schema: crearDoctorSchema }) datos: CrearDoctor) {
    return this.doctores.crear(datos);
  }

  /** Editar nombre o activar/desactivar. Los doctores no se borran. */
  @Patch(':id')
  @Can(RolPolicy, 'configurar')
  editar(@Param('id', { schema: idSchema }) id: string, @Body({ schema: editarDoctorSchema }) datos: EditarDoctor) {
    return this.doctores.editar(id, datos);
  }
}
