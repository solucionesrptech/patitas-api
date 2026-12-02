import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { CredencialesService } from './credenciales.service.js';
import { JwtAuth } from './jwt-auth.provider.js';
import { RolPolicy } from './rol.policy.js';
import { UsuariosRepository } from './usuarios.repository.js';

@Module({
  controllers: [AuthController],
  providers: [UsuariosRepository, CredencialesService, JwtAuth, RolPolicy],
})
export class AuthModule {}
