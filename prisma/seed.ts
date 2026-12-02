// Crea (o actualiza) los usuarios iniciales del MVP a partir de variables de .env.
// Ejecutar con: npx prisma db seed
import 'dotenv/config';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Rol } from '../src/generated/prisma/client.js';

function requerida(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta la variable ${nombre} en .env`);
  return valor;
}

const usuariosIniciales = [
  {
    nombre: 'Superusuario',
    usuario: requerida('SEED_SUPERUSUARIO_USUARIO'),
    password: requerida('SEED_SUPERUSUARIO_PASSWORD'),
    rol: Rol.SUPERUSUARIO,
  },
  {
    nombre: 'Administradora',
    usuario: requerida('SEED_ADMINISTRADORA_USUARIO'),
    password: requerida('SEED_ADMINISTRADORA_PASSWORD'),
    rol: Rol.ADMINISTRADORA,
  },
];

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: requerida('DATABASE_URL') }),
});
const hasher = new PasswordHasher();

try {
  for (const u of usuariosIniciales) {
    const passwordHash = await hasher.hash(u.password);
    await prisma.usuario.upsert({
      where: { usuario: u.usuario },
      update: { nombre: u.nombre, passwordHash, rol: u.rol, activo: true },
      create: { nombre: u.nombre, usuario: u.usuario, passwordHash, rol: u.rol },
    });
    console.log(`Usuario listo: ${u.usuario} (${u.rol})`);
  }
} finally {
  await prisma.$disconnect();
}
