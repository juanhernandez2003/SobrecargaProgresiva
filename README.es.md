# Sobrecarga Progresiva

> 🇬🇧 English version, architecture and engineering decisions: [README.md](README.md)

App personal para registrar pesos, repeticiones y descansos en el gym y ver, serie por serie, lo que hiciste la sesión anterior para superarlo.

- **Frontend:** React 19 + TypeScript + Vite, instalable en el iPhone como PWA (`frontend/`).
- **Backend:** Java 21 + Spring Boot 3.5 + JPA (`backend/`). H2 en archivo para local, PostgreSQL en producción.
- **Un solo despliegue:** Spring Boot sirve la API en `/api` y el front compilado en `/` (ver `Dockerfile`).

Las reglas de negocio (RN-01 a RN-72) están en `docs/reglas-de-negocio.md`. El código las cita por número.

```
backend/
  dominio/       Lógica pura: regla de sobrecarga, ciclo de la rutina, normalizaciones (con tests JUnit)
  modelo/        Entidades JPA: Ejercicio, DiaRutina, EjercicioDia, Sesion, Serie, Sustitucion…
  repositorio/   Spring Data
  servicio/      RutinaServicio, SesionServicio (escritura), ConsultaServicio (lectura), RespaldoServicio
  api/           DTOs (contrato JSON)
  web/           Controladores, filtro de API key, manejo de errores
frontend/src/
  dominio/       Copia en TS de la regla de sobrecarga (tests con Vitest) y formatos
  estado/        Sesión en curso local, cola de sincronización, caché
  pantallas/     Inicio, Sesion (listado), Ejercicio, Rutina, Ajustes
  componentes/   Calendario, Stepper, Hoja, Comparacion…
```

## Correr en local

Necesitas Java 21, Maven y Node 20 o superior.

**Terminal 1, backend** (API en http://localhost:8080, datos en `backend/data/`):

```bash
cd backend
mvn spring-boot:run
```

**Terminal 2, frontend** (http://localhost:5173, redirige `/api` al backend):

```bash
cd frontend
npm install
npm run dev
```

En local no hace falta API key: si `APP_API_KEY` está vacía, la API queda abierta. Para probarla con clave: `APP_API_KEY=mi-clave mvn spring-boot:run` (en PowerShell: `$env:APP_API_KEY="mi-clave"; mvn spring-boot:run`).

### Probar en el iPhone desde tu red

Con las dos terminales corriendo, `npm run dev` muestra una dirección `Network: http://192.168.x.x:5173`. Ábrela en Safari desde el iPhone conectado al mismo Wi-Fi. Por HTTP el service worker no se activa, pero todo lo demás funciona igual.

### Tests

```bash
cd backend && mvn test      # dominio + flujo completo de la API con MockMvc
cd frontend && npm test     # regla de sobrecarga en TypeScript (mismos casos que en Java)
```

Las pruebas de punta a punta usan un navegador de verdad (Chromium con tamaño de iPhone) sobre la demo: empiezan el día sugerido, registran una serie, terminan la sesión y la buscan en el calendario de hoy. Playwright levanta solo el backend con el perfil `demo` y el front compilado:

```bash
cd frontend
npx playwright install chromium   # una sola vez
npm run e2e                       # compila el front, levanta los dos servidores y corre e2e/
```

### Todo junto, como en producción

```bash
docker compose up --build   # PostgreSQL + app en http://localhost:8080 (API key: cambia-esta-clave)
```

## Desplegar gratis (Render + Neon)

Render aloja la app (Docker) y Neon la base de datos PostgreSQL. Se usa Neon porque la base gratuita de Render se borra a los 30 días; la de Neon no borra datos.

1. **Sube el proyecto a GitHub** (repositorio privado si prefieres).
2. **Crea la base en Neon** (neon.com → New project). Copia la cadena de conexión; se ve así:
   `postgresql://USUARIO:CLAVE@ep-xxxx.us-east-2.aws.neon.tech/neondb?sslmode=require`
3. **Crea el servicio en Render** (render.com → New → Web Service → tu repo). Elige *Docker* como runtime y el plan *Free*.
4. **Variables de entorno** en Render, armadas a partir de la cadena de Neon:

   | Variable | Valor |
   | --- | --- |
   | `SPRING_DATASOURCE_URL` | `jdbc:postgresql://ep-xxxx.us-east-2.aws.neon.tech/neondb?sslmode=require` |
   | `SPRING_DATASOURCE_USERNAME` | `USUARIO` |
   | `SPRING_DATASOURCE_PASSWORD` | `CLAVE` |
   | `APP_API_KEY` | una clave larga inventada por ti |

5. Espera el primer deploy y abre la URL `https://tu-app.onrender.com`. La app te pedirá la API key una sola vez.

Render duerme el servicio tras 15 minutos sin tráfico y tarda alrededor de un minuto en despertar. La app abre igual al instante con los datos guardados en el teléfono, y las series que registres mientras despierta se envían solas después.

### Demo pública (opcional, gratis)

Para que alguien pruebe la app sin tu API key, crea un segundo servicio que corra la misma imagen en modo demo: datos de ejemplo inventados en una base H2 en memoria, sin clave y sin ninguna conexión a Neon.

1. render.com → New → Web Service → el mismo repo. Runtime *Docker*, plan *Free*, nombre por ejemplo `sobrecarga-demo`.
2. Una sola variable de entorno: `SPRING_PROFILES_ACTIVE` = `demo`. **No** pongas `SPRING_DATASOURCE_URL` ni las otras de Neon: si la demo ve una base que no sea H2 en memoria, se niega a arrancar.
3. En el servicio principal, agrega `APP_DEMO_URL` = la URL del servicio demo (p. ej. `https://sobrecarga-demo.onrender.com`). La pantalla de la API key mostrará el botón **Probar la demo**.

Lo que alguien registre en la demo se borra cuando el servicio se duerme (15 minutos sin visitas) y al despertar vuelven los datos de ejemplo, con fechas recientes. No le pongas el ping de cron-job.org: así solo gasta horas gratis de Render cuando alguien la usa.

### Que no se duerma (opcional, gratis)

Para no esperar ese minuto, un servicio externo puede visitar `/api/salud` cada 10 minutos. Ese endpoint no toca la base de datos, y el pool de conexiones no guarda conexiones ociosas (`application.properties`), así que Neon sigue durmiendo cuando no la usas: su plan gratis da unas 400 horas al mes y Render, 750.

1. Crea una cuenta en [cron-job.org](https://cron-job.org) (gratis).
2. **Create cronjob** → URL: `https://TU-APP.onrender.com/api/salud`.
3. Horario: *Every 10 minutes*; en las opciones avanzadas, zona horaria *America/Bogota* y horas de 5 a 23 (de noche no hace falta).
4. Guarda. En el historial del cronjob deberías ver respuestas `200`.

No uses GitHub Actions para esto: en un repositorio privado cada ejecución cuenta al menos un minuto y cada 10 minutos se pasa de los 2,000 minutos gratis del mes.

## Instalar en el iPhone

1. Abre la URL de Render en **Safari**.
2. Toca Compartir → **Agregar a pantalla de inicio**.
3. Ábrela desde el ícono: se ve a pantalla completa, sin barra de Safari.

## Respaldo

Ajustes → Exportar descarga un JSON con todo (en el iPhone abre la hoja de compartir para guardarlo en Archivos). Importar reemplaza todo el contenido del servidor por el del archivo.

### Respaldo automático semanal

`.github/workflows/respaldo.yml` descarga el respaldo cada lunes a las 4:17 a. m. (hora de Bogotá) y lo guarda como `respaldos/AAAA-MM-DD.json` en un repositorio **privado** aparte (por defecto `TU-USUARIO/sobrecarga-respaldos`). Así este repositorio puede ser público sin exponer tus datos de entrenamiento. Usa unos 4 minutos de GitHub Actions al mes. Las fotos no van en el respaldo.

Para activarlo:

1. Crea en GitHub un repositorio privado llamado `sobrecarga-respaldos` (puede estar vacío).
2. Crea un token de grano fino en **Settings (de tu perfil) → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**: en *Repository access* elige *Only select repositories* → `sobrecarga-respaldos`, y en *Permissions → Contents* elige *Read and write*. Nada más.
3. En este repositorio, **Settings → Secrets and variables → Actions → New repository secret**, crea:

| Secreto | Valor |
| --- | --- |
| `APP_URL` | la URL de Render, p. ej. `https://TU-APP.onrender.com` |
| `APP_API_KEY` | la misma `APP_API_KEY` de Render |
| `RESPALDOS_TOKEN` | el token del paso 2 |

Si tu repositorio de respaldos tiene otro nombre, crea la variable `RESPALDOS_REPO` (pestaña *Variables*) con `usuario/nombre`. Cuando el token venza, el respaldo falla y GitHub te avisa por correo: genera uno nuevo y reemplaza el secreto.

Para probarlo sin esperar al lunes: pestaña **Actions → Respaldo semanal → Run workflow**. Para restaurar uno: descárgalo del repositorio de respaldos y usa Ajustes → Importar.

## Widget del iPhone

`GET /api/widget` es la única ruta con datos que no pide API key (RN-65). Devuelve solo los nombres de los días del ciclo, cuál toca y las fechas de los entrenos de las últimas 5 semanas:

```json
{ "ciclo": ["Push", "Pull", "Legs"], "sugerido": 3, "entrenos": [{ "fecha": "2026-12-14", "nombre": "Push", "posicion": 1 }] }
```

## Licencia

[MIT](LICENSE)
