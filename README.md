# Sobrecarga Progresiva

App personal para registrar pesos, repeticiones y descansos en el gym y ver, serie por serie, lo que hiciste la sesión anterior para superarlo.

- **Frontend:** React 19 + TypeScript + Vite, instalable en el iPhone como PWA (`frontend/`).
- **Backend:** Java 21 + Spring Boot 3.5 + JPA (`backend/`). H2 en archivo para local, PostgreSQL en producción.
- **Un solo despliegue:** Spring Boot sirve la API en `/api` y el front compilado en `/` (ver `Dockerfile`).

Las reglas de negocio (RN-01 a RN-65) están en `docs/reglas-de-negocio.md`. El código las cita por número.

```
backend/
  dominio/       Lógica pura: regla de sobrecarga, ciclo de la rutina, normalizaciones (con tests JUnit)
  modelo/        Entidades JPA: Ejercicio, DiaRutina, EjercicioDia, Sesion, Serie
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

## Instalar en el iPhone

1. Abre la URL de Render en **Safari**.
2. Toca Compartir → **Agregar a pantalla de inicio**.
3. Ábrela desde el ícono: se ve a pantalla completa, sin barra de Safari.

## Respaldo

Ajustes → Exportar descarga un JSON con todo (en el iPhone abre la hoja de compartir para guardarlo en Archivos). Importar reemplaza todo el contenido del servidor por el del archivo.

## Widget del iPhone

`GET /api/widget` es la única ruta con datos que no pide API key (RN-65). Devuelve solo los nombres de los días del ciclo, cuál toca y las fechas de los entrenos de las últimas 5 semanas:

```json
{ "ciclo": ["Push", "Pull", "Legs"], "sugerido": 3, "entrenos": [{ "fecha": "2026-12-14", "nombre": "Push", "posicion": 1 }] }
```
