import { Module } from '@nestjs/common';
import { JornadasController } from './jornadas.controller.js';
import { JornadasService } from './jornadas.service.js';

/** Jornadas: fecha + sede + doctores del día. */
@Module({
  controllers: [JornadasController],
  providers: [JornadasService],
})
export class JornadasModule {}
