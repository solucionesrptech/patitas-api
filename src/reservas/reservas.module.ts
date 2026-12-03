import { Module } from '@nestjs/common';
import { ReservasController } from './reservas.controller.js';
import { ReservasService } from './reservas.service.js';

/** Reservas: agenda por día y creación (editar, mover y cancelar en la fase 4). */
@Module({
  controllers: [ReservasController],
  providers: [ReservasService],
})
export class ReservasModule {}
