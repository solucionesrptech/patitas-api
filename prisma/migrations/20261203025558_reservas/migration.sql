-- CreateEnum
CREATE TYPE "Especie" AS ENUM ('PERRO', 'GATO');

-- CreateEnum
CREATE TYPE "Sexo" AS ENUM ('MACHO', 'HEMBRA');

-- CreateEnum
CREATE TYPE "EstadoReserva" AS ENUM ('ACTIVA', 'CANCELADA');

-- CreateTable
CREATE TABLE "reservas" (
    "id" UUID NOT NULL,
    "jornada_id" UUID NOT NULL,
    "hora" INTEGER NOT NULL,
    "doctor_id" UUID NOT NULL,
    "nombre_dueno" TEXT NOT NULL,
    "nombre_mascota" TEXT NOT NULL,
    "especie" "Especie" NOT NULL,
    "sexo" "Sexo" NOT NULL,
    "edad_anios" INTEGER NOT NULL,
    "edad_meses" INTEGER NOT NULL,
    "abono" INTEGER NOT NULL,
    "estado" "EstadoReserva" NOT NULL DEFAULT 'ACTIVA',
    "cancelada_en" TIMESTAMPTZ(3),
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "reservas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reservas_jornada_id_hora_estado_idx" ON "reservas"("jornada_id", "hora", "estado");

-- CreateIndex
CREATE INDEX "reservas_doctor_id_idx" ON "reservas"("doctor_id");

-- AddForeignKey
ALTER TABLE "reservas" ADD CONSTRAINT "reservas_jornada_id_fkey" FOREIGN KEY ("jornada_id") REFERENCES "jornadas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservas" ADD CONSTRAINT "reservas_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "doctores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Reglas que la base también garantiza (además de la API).
ALTER TABLE "reservas" ADD CONSTRAINT "reservas_hora_check" CHECK ("hora" BETWEEN 10 AND 21);
ALTER TABLE "reservas" ADD CONSTRAINT "reservas_abono_check" CHECK ("abono" >= 0);
ALTER TABLE "reservas" ADD CONSTRAINT "reservas_edad_check" CHECK ("edad_anios" BETWEEN 0 AND 30 AND "edad_meses" BETWEEN 0 AND 11);
