-- CreateTable
CREATE TABLE "jornadas" (
    "id" UUID NOT NULL,
    "fecha" DATE NOT NULL,
    "sede_id" UUID NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "jornadas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jornada_doctores" (
    "jornada_id" UUID NOT NULL,
    "doctor_id" UUID NOT NULL,

    CONSTRAINT "jornada_doctores_pkey" PRIMARY KEY ("jornada_id","doctor_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "jornadas_fecha_key" ON "jornadas"("fecha");

-- CreateIndex
CREATE INDEX "jornadas_sede_id_idx" ON "jornadas"("sede_id");

-- CreateIndex
CREATE INDEX "jornada_doctores_doctor_id_idx" ON "jornada_doctores"("doctor_id");

-- AddForeignKey
ALTER TABLE "jornadas" ADD CONSTRAINT "jornadas_sede_id_fkey" FOREIGN KEY ("sede_id") REFERENCES "sedes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jornada_doctores" ADD CONSTRAINT "jornada_doctores_jornada_id_fkey" FOREIGN KEY ("jornada_id") REFERENCES "jornadas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jornada_doctores" ADD CONSTRAINT "jornada_doctores_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "doctores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
