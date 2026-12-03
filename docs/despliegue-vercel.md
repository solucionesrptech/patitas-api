# Despliegue en Vercel y protección de la API

Este documento cubre cómo está publicada la herramienta, qué protege a la API y qué hacer si algo falla.
**No contiene claves**: los valores secretos solo existen en Vercel como variables "sensibles" (no se pueden leer de vuelta, ni desde el panel ni por API). Las reglas del WAF **no** contienen la clave.

## Arquitectura

```
Navegador ──► patitas-web (Next, Vercel) ──[x-patitas-clave + JWT]──► patitas-api (Nest, Vercel) ──► Neon (production)
                   ▲ WAF: "Limite login"                ▲ WAF: "Solo servidores de Patitas" + "Limite login API"
```

- El navegador **nunca** llama a la API. Todas las llamadas salen del servidor de Next (`src/lib/api.ts`, `apiFetch`).
- Equipo de Vercel: `solucionesrptechs-projects` (plan **Hobby**). Región de funciones: `cle1` (Cleveland, cerca de Neon `aws-us-east-2`).
- Proyectos: `patitas-web` y `patitas-api`, conectados a sus repos de GitHub; cada push a `main` publica en producción.
- Direcciones de producción:
  - Web: la que asigne Vercel al proyecto `patitas-web` (ver `vercel project ls`).
  - API: `https://patitas-api-solucionesrptechs-projects.vercel.app`
- Protección de Vercel (Vercel Authentication): **solo en previews**. Producción se usa con el login de Patitas.

## Variables de entorno (production)

| Proyecto | Variable | Tipo | Para qué |
|---|---|---|---|
| patitas-api | `DATABASE_URL` | sensible | Conexión con pooling a Neon `production` |
| patitas-api | `JWT_SECRET` | sensible | Firma de los tokens de sesión (8 h) |
| patitas-api | `API_CLAVE_INTERNA` | sensible | Clave entre servidores (ver abajo) |
| patitas-web | `API_CLAVE_INTERNA` | sensible | La misma clave; la envía en la cabecera `x-patitas-clave` |
| patitas-web | `API_URL` | texto | Dirección de producción de la API |

Los cambios de variables **solo aplican al siguiente despliegue** (hay que volver a publicar).

## Capas de protección de la API

1. **WAF "Solo servidores de Patitas"** (patitas-api): `deny` (403) a toda petición **sin** la cabecera `x-patitas-clave`. Corta en el borde los escaneos y accesos directos, antes de ejecutar la función (el tráfico bloqueado no se cobra). La regla solo comprueba que la cabecera exista: **no guarda la clave**, porque las condiciones del WAF se almacenan en texto plano y cualquiera con acceso al proyecto podría leerlas.
2. **Middleware de clave interna** (`src/comun/clave-interna.ts`): es el que **valida el valor** de la clave (con la variable sensible `API_CLAVE_INTERNA`). Una cabecera inventada pasa el WAF pero muere aquí con 403.
   - Con `API_CLAVE_INTERNA`: exige la cabecera en **todas** las rutas (comparación en tiempo constante) → 403 `Acceso no permitido`.
   - En Vercel **sin** la variable: responde 503 a todo (falla cerrada, nunca queda abierta por olvido).
   - En local sin la variable: deja pasar (desarrollo y pruebas).
3. **JWT + roles** (`@nestjs/authentication` + `@nestjs/authorization`): sin cambios. Toda ruta sigue exigiendo token y `@Can(...)`, salvo `POST /auth/login` (`@Public`).

La clave se generó con `crypto.randomBytes(32)` (256 bits, base64url) y nunca se escribió en archivos, logs ni commits. El middleware no registra cabeceras, y el registro de tráfico del firewall no guarda valores de cabeceras personalizadas (sus dimensiones son IP, JA4, ASN, user-agent, ruta, regla, host, bot, país y acción).

Historial: el 2026-12-03 un primer borrador de la regla comparaba el valor de la clave. Se descartó sin publicarse y la clave se rotó.

## Límite de intentos de login (WAF Rate Limiting)

| Proyecto | Regla | Condición | Límite | Al superarlo |
|---|---|---|---|---|
| patitas-web | `Limite login` | `POST /login` | 10 por 60 s por IP | 429 |
| patitas-api | `Limite login API` | `POST /auth/login` | 30 por 60 s por IP | 429 |

- La IP real del usuario la ve **patitas-web**; la API ve la IP del servidor de la web, por eso su límite es más holgado (segunda capa).
- Los contadores son **por región** y con ventana fija.
- Reemplaza a `@nestjs/throttler`, que no arranca en Vercel con Nest 12: su versión 6.8.0 (la última) es CommonJS y hace `require('@nestjs/common')`, que en Nest 12 es solo ESM. Node 24 lo tolera en local, pero el cargador de funciones de Vercel no (`ERR_REQUIRE_ESM`).

## Límites y costos del plan Hobby (verificado el 2026-12-03)

- Reglas personalizadas del WAF: **3 por proyecto**, de las cuales **1 puede ser de rate limiting**. Uso actual: patitas-api 2 (1 de rate limit), patitas-web 1 (1 de rate limit).
- Rate limiting: claves de conteo IP o JA4, ventana fija, ventana de 10 s a 10 min.
- Incluye **1.000.000 de peticiones permitidas** por rate limiting; el tráfico bloqueado por el WAF o por DDoS **no se cobra**.
- Protección DDoS automática incluida.
- El plan Hobby está pensado para uso personal y no comercial. Si Patitas Callejeras lo usa como herramienta de una organización, revisar los términos de Vercel y considerar el plan Pro (vercel.com/pricing).

## Base de datos de producción

- `DATABASE_URL` de patitas-api apunta al endpoint `ep-divine-mountain-bexo5rul` (pooler), que es la rama **`production`** (`br-orange-boat-bebnpcme`) de Neon. La rama `qa` (`br-summer-shape-bex3ggd5`) es solo para desarrollo.
- Migraciones aplicadas en production (verificado el 2026-12-03 en `_prisma_migrations`): `inicial`, `sedes_doctores`, `jornadas`, `reservas`.
- Migraciones nuevas: aplicarlas primero en `qa` y, con autorización, en production con `npx prisma migrate deploy` usando la conexión directa de production, **antes** de publicar el código que las necesita.

## Orden de publicación (para no dejar el login sin protección)

1. Publicar las reglas del WAF en **ambos** proyectos (`firewall publish`). Así quedan activas antes de que haya código funcionando.
2. Comprobar que la API responde 403 sin cabecera.
3. Hacer push de patitas-api y esperar a que el despliegue quede `READY`.
4. Hacer push de patitas-web y esperar a que quede `READY`.
5. Verificación (abajo).

## Publicar o cambiar reglas del WAF

Los cambios de reglas quedan como **borrador** hasta publicarlos. Desde `patitas-api` (CLI con sesión iniciada: `npx vercel@latest login`):

```
npx vercel@latest firewall diff    --project patitas-api --scope solucionesrptechs-projects
npx vercel@latest firewall publish --project patitas-api --scope solucionesrptechs-projects
npx vercel@latest firewall diff    --project patitas-web --scope solucionesrptechs-projects
npx vercel@latest firewall publish --project patitas-web --scope solucionesrptechs-projects
```

Descartar un borrador: `firewall discard --project <proyecto> --yes`.

## Verificación después de publicar

Con cuentas ficticias (no tocan datos reales):

1. `GET https://<api>/` sin cabecera → **403** (WAF).
2. `POST https://<api>/auth/login` sin cabecera → **403** (WAF).
3. `GET https://<api>/` con `x-patitas-clave: inventada` → **403** (middleware).
4. Login en la web con un usuario ficticio → "Usuario o contraseña incorrectos" (prueba que la web llega a la API con la clave válida y que la API consulta la base).
5. 11 intentos de login en la web con el usuario ficticio en menos de 1 minuto → el 11.º responde **429**.
6. Que la consulta llegó a `production`: el compute de la rama production registra actividad después de la prueba (Neon).
7. Inicio de sesión real: lo hace una persona del equipo (no se usan cuentas reales en pruebas automáticas); en Configuración → Sedes debe verse la lista de production.
8. Previews de Vercel → piden login de Vercel.

## Recuperación ante problemas

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| La web muestra error al cargar datos y la API responde **403** a la web | La clave de la web y la de la API no coinciden (o un proyecto no se volvió a publicar tras cambiarla) | Rotar la clave (abajo) y volver a publicar ambos proyectos |
| La API responde **503** "Servicio no disponible" | Falta `API_CLAVE_INTERNA` en patitas-api | Cargarla (`vercel env add API_CLAVE_INTERNA production --sensitive`) y volver a publicar la API |
| Usuarios legítimos reciben **429** al entrar | Muchos intentos desde la misma IP (p. ej. oficina compartida) | Esperar 1 minuto; si se repite, desactivar la regla: `firewall rules disable "Limite login" --project patitas-web` y `firewall publish`; luego subir el límite con `rules update` |
| Todo falla tras publicar reglas | Regla mal configurada | `firewall rules disable "<regla>" --project <proyecto>` + `publish`. La API sigue protegida por el middleware y el JWT |
| Un despliegue nuevo rompió algo | Código | Instant Rollback en el panel de Vercel o `npx vercel@latest rollback --scope solucionesrptechs-projects` desde la carpeta del proyecto |
| La API no arranca (`FUNCTION_INVOCATION_FAILED`) | Error al iniciar | Revisar los logs de ejecución del proyecto en Vercel (Runtime Logs) |

### Rotar la clave interna

La regla del WAF no contiene la clave, así que rotarla no requiere tocar el firewall.

1. Generar una clave nueva sin mostrarla, por ejemplo con un script que la pase por entrada estándar a `vercel env add` (no pegarla en chats ni archivos).
2. Cargarla con `--force` en **ambos** proyectos: `vercel env add API_CLAVE_INTERNA production --sensitive --force`.
3. Volver a publicar patitas-api y patitas-web (las variables nuevas aplican al siguiente despliegue): `vercel redeploy` o un push.

Entre el despliegue de uno y otro proyecto la web puede recibir 403 durante unos segundos: hacerlo fuera del horario de atención.
