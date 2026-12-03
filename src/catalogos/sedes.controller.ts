import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { RolPolicy } from '../auth/rol.policy.js';
import { crearSedeSchema, editarSedeSchema, idSchema, type CrearSede, type EditarSede } from './catalogos.schemas.js';
import { SedesService } from './sedes.service.js';

@Controller('sedes')
export class SedesController {
  constructor(private readonly sedes: SedesService) {}

  /** Lectura para ambos roles (las jornadas y reservas muestran la sede). `?activas=true` filtra. */
  @Get()
  @Can(RolPolicy, 'reservar')
  listar(@Query('activas') activas?: string) {
    return this.sedes.listar(activas === 'true');
  }

  @Post()
  @Can(RolPolicy, 'configurar')
  crear(@Body({ schema: crearSedeSchema }) datos: CrearSede) {
    return this.sedes.crear(datos);
  }

  /** Editar nombre/dirección o activar/desactivar. Las sedes no se borran. */
  @Patch(':id')
  @Can(RolPolicy, 'configurar')
  editar(@Param('id', { schema: idSchema }) id: string, @Body({ schema: editarSedeSchema }) datos: EditarSede) {
    return this.sedes.editar(id, datos);
  }
}
