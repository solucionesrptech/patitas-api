import { Body, Controller, Delete, Get, HttpCode, Param, Put, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { RolPolicy } from '../auth/rol.policy.js';
import { fechaSchema, guardarJornadaSchema, rangoSchema, type GuardarJornada, type Rango } from './jornadas.schemas.js';
import { JornadasService } from './jornadas.service.js';

@Controller('jornadas')
export class JornadasController {
  constructor(private readonly jornadas: JornadasService) {}

  /** Jornadas de un rango de fechas (ambos roles: el calendario de reservas las usa). */
  @Get()
  @Can(RolPolicy, 'reservar')
  listar(@Query({ schema: rangoSchema }) rango: Rango) {
    return this.jornadas.listar(rango);
  }

  /** Crea o reemplaza la jornada del día: solo superusuario. */
  @Put(':fecha')
  @Can(RolPolicy, 'configurar')
  guardar(@Param('fecha', { schema: fechaSchema }) fecha: string, @Body({ schema: guardarJornadaSchema }) datos: GuardarJornada) {
    return this.jornadas.guardar(fecha, datos);
  }

  @Delete(':fecha')
  @HttpCode(204)
  @Can(RolPolicy, 'configurar')
  quitar(@Param('fecha', { schema: fechaSchema }) fecha: string) {
    return this.jornadas.quitar(fecha);
  }
}
