import { Body, Controller, Get, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { CurrentUser, Public, TokenService } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { CredencialesService } from './credenciales.service.js';
import { loginSchema, type Login } from './auth.schemas.js';
import type { UsuarioSesion } from './usuario-sesion.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly credenciales: CredencialesService,
    private readonly tokens: TokenService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  // Límite de intentos: regla de rate limit del WAF de Vercel (docs/despliegue-vercel.md).
  async login(@Body({ schema: loginSchema }) body: Login) {
    const user = await this.credenciales.verificar(body.usuario, body.password);
    if (!user) throw new UnauthorizedException('Usuario o contraseña incorrectos');
    const { accessToken, expiresIn } = await this.tokens.issue(user.id, { method: 'password' });
    return { accessToken, expiresIn, usuario: user };
  }

  @Get('me')
  @Can.Anyone()
  me(@CurrentUser() user: UsuarioSesion) {
    return user;
  }
}
