import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { RolPolicy } from '../auth/rol.policy.js';
import { fechaSchema } from '../jornadas/jornadas.schemas.js';
import { crearReservaSchema, type CrearReserva } from './reservas.schemas.js';
import { ReservasService } from './reservas.service.js';

@Controller()
@Can(RolPolicy, 'reservar')
export class ReservasController {
  constructor(private readonly reservas: ReservasService) {}

  /** Agenda del día: 12 horas con ocupación y reservas activas. */
  @Get('jornadas/:fecha/agenda')
  agenda(@Param('fecha', { schema: fechaSchema }) fecha: string) {
    return this.reservas.agenda(fecha);
  }

  @Post('reservas')
  crear(@Body({ schema: crearReservaSchema }) datos: CrearReserva) {
    return this.reservas.crear(datos);
  }
}
