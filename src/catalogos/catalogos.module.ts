import { Module } from '@nestjs/common';
import { DoctoresController } from './doctores.controller.js';
import { DoctoresService } from './doctores.service.js';
import { SedesController } from './sedes.controller.js';
import { SedesService } from './sedes.service.js';

/** Catálogos de configuración: sedes y doctores. */
@Module({
  controllers: [SedesController, DoctoresController],
  providers: [SedesService, DoctoresService],
})
export class CatalogosModule {}
