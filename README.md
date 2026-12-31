# Sobrecarga Progresiva

[![CI](https://github.com/juanhernandez2003/SobrecargaProgresiva/actions/workflows/ci.yml/badge.svg)](https://github.com/juanhernandez2003/SobrecargaProgresiva/actions/workflows/ci.yml)
![Java 21](https://img.shields.io/badge/Java-21-orange)
![Spring Boot 3.5](https://img.shields.io/badge/Spring_Boot-3.5-6db33f)
![React 19](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![PWA](https://img.shields.io/badge/PWA-offline--first-5a0fc8)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

**An offline-first workout tracker for progressive overload.** Log weight, reps and rest for every set, see exactly what you did last time *set by set*, and get told in real time whether you actually beat it.

I built it because I train every day and every gym app I tried showed my history but never answered the one question that matters mid-workout: *"what do I need to do on this next set to make progress?"* I use it daily on my iPhone.

> 🇪🇸 Documentación de instalación y despliegue en español: [README.es.md](README.es.md)

## Try the demo

Open the demo directly at **[sobrecarga-demo.onrender.com](https://sobrecarga-demo.onrender.com)**, or open [the app](https://sobrecarga-3207.onrender.com) and tap **Probar la demo** on the API key screen. No key, no sign-up: it is a separate demo instance with eight weeks of invented Push/Pull/Legs training, so you can browse past sessions, start today's workout, log sets and see the overload check. The interface is in Spanish.

The demo runs the same Docker image with the `demo` Spring profile and an in-memory H2 database seeded at startup. It has no connection to the real database, refuses to start if one is configured, and anything you log is wiped when the free instance goes to sleep. The first load can take about a minute while it wakes up.

<p align="center">
  <img src="docs/screenshots/home.png" width="230" alt="Home: suggested routine day and training calendar">
  <img src="docs/screenshots/set.png" width="230" alt="Logging a set against last session's numbers">
  <img src="docs/screenshots/overload.png" width="230" alt="Overload check after the last set">
  <img src="docs/screenshots/profile.png" width="230" alt="Profile: body weight, BMI and weight trend">
</p>
<p align="center"><sub>Screenshots taken from the public demo (sample data).</sub></p>

## What it does

- **Set-by-set comparison.** While logging set *n*, you see set *n* of the previous session of the same routine day (weight, reps, rest) plus today's target.
- **Progressive overload check.** After the last planned set, the app evaluates the exercise: overload happened if today's top weight *or* total volume beats last time. If not, it tells you how much volume is missing and the exact reps you need in one extra set.
- **Double progression coaching.** Before each exercise it suggests today's weight and reps from your target rep range, flags exercises stalled for 3+ sessions and suggests a deload.
- **Works with no signal.** Gyms have bad reception. Every change is saved on the phone first and synced to the server in order, with retries and exponential backoff. The app opens instantly even while the free-tier server is waking up.
- **Real gym edge cases:** kg/lb mixed in one set (a 20 kg bar with 25 lb plates), dropsets, unilateral exercises, timed exercises (planks, cardio), swapping an exercise for today only, rest timers that survive a locked screen.
- **Beyond the workout:** body weight log with chart and BMI, progress photos with side-by-side comparison, a 3/6/12-month training heatmap, configurable reminders and an iPhone Home Screen widget.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript (strict), Vite, hand-written CSS, PWA (service worker + web manifest) |
| Backend | Java 21, Spring Boot 3.5, Spring Data JPA, Bean Validation |
| Database | PostgreSQL (Neon) in production, H2 file database for local development |
| Testing | JUnit 5 + MockMvc (65 tests), Vitest (47 tests) |
| Delivery | Multi-stage Docker image, Render, GitHub Actions (CI + weekly automated backups) |

No UI library and no state management library: the frontend has zero runtime dependencies besides React.

## Architecture

One container serves both the API (`/api/**`) and the compiled frontend (`/`), so there is no CORS and a single free-tier service hosts everything.

```mermaid
flowchart LR
    subgraph Phone["iPhone (installed PWA)"]
        UI["React UI<br/>screens + components"]
        DOM["Domain rules (TS)<br/>overload, progression"]
        Q["Sync queue<br/>(localStorage)"]
        C["Local cache<br/>routine, last sessions"]
        SW["Service worker<br/>app shell cache"]
        UI --> DOM
        UI --> Q
        UI --> C
    end

    W["iPhone widget"]

    subgraph Render["Render (Docker)"]
        F["ApiKeyFilter"]
        CTRL["REST controllers"]
        SVC["Services<br/>write / read split"]
        DJ["Domain rules (Java)<br/>same cases as TS"]
        REPO["Spring Data JPA"]
        F --> CTRL --> SVC --> REPO
        SVC --> DJ
    end

    DB[("PostgreSQL<br/>Neon")]
    GH["GitHub Actions<br/>weekly backup"]
    CRON["cron-job.org<br/>keep-alive ping"]

    Q -- "HTTPS + X-API-Key<br/>ordered, retried" --> F
    W -- "GET /api/widget<br/>(read-only, public)" --> F
    CRON -- "GET /api/salud" --> F
    GH -- "GET /api/respaldo" --> F
    REPO --> DB
```

### How an offline set reaches the server

```mermaid
sequenceDiagram
    participant U as User
    participant App as React app
    participant Q as Sync queue (phone)
    participant API as Spring Boot API
    participant DB as PostgreSQL

    U->>App: Finish set (no signal)
    App->>Q: enqueue PUT /api/... (persisted)
    App-->>U: Rest timer starts immediately
    Q-xAPI: network error
    Note over Q: retry with exponential backoff,<br/>on reconnect and when the app regains focus
    Q->>API: PUT /api/... (same order)
    API->>DB: upsert by client-generated UUID
    API-->>Q: 200 OK
    Q->>Q: dequeue
```

### Project layout

```
backend/src/main/java/.../sobrecarga/
  dominio/       Pure business logic: overload rule, routine cycle, unit handling (no Spring)
  demo/          Demo mode: sample-data generator and the in-memory-only guard
  modelo/        JPA entities
  repositorio/   Spring Data repositories
  servicio/      Write services, read service (ConsultaServicio), backup service
  api/           DTOs: the JSON contract
  web/           Controllers, API key filter, cache headers, error handling
frontend/src/
  dominio/       TypeScript port of the overload and progression rules (+ Vitest tests)
  estado/        Offline store, sync queue, in-progress session, preferences
  pantallas/     Screens: Home, Session, Exercise, Routine, Profile, Settings
  componentes/   Calendar, Stepper, bottom sheets, charts, photo comparison…
docs/
  reglas-de-negocio.md   72 numbered business rules (RN-01 … RN-72)
```

## Engineering decisions

- **Specification first.** Behavior is written down as 72 numbered business rules in [`docs/reglas-de-negocio.md`](docs/reglas-de-negocio.md) before it is coded. Code and tests cite rules by number (`// RN-29`), so every behavior is traceable to a requirement and every change starts by editing the rule.
- **Offline-first instead of "loading…".** The free Render tier sleeps after 15 minutes and takes about a minute to wake up. Rather than paying for an always-on server, the client owns the session: it writes locally, renders from cache and syncs through an ordered queue. Client-generated UUIDs make retries idempotent.
- **The same rule in two languages, tested with the same cases.** The overload rule runs on the phone (instant feedback with no signal) and on the server (source of truth). Both implementations share test cases so they cannot drift apart.
- **Weights stored in kg at full precision, plus the unit they were entered in.** Comparisons are always done in kg, so switching units between sessions never changes the result, and converting 95 lb → kg → lb returns exactly 95.
- **Pure domain layer.** `dominio/` has no Spring or JPA imports, which keeps the core rules unit-testable in milliseconds.
- **Free-tier engineering.** Database connection pool with no idle connections so Neon can suspend; a keep-alive endpoint that never touches the database; a storage gauge that warns at 95% of the 1 GB free quota; JVM tuned for 512 MB of RAM.
- **A public demo that cannot touch real data.** Recruiters should not need my API key, and the demo must not be able to write to my training log. Instead of a "guest" flag inside the production server, the demo is a second instance of the same image with its own in-memory database: isolation comes from the deployment, not from code paths that could have bugs. The sample data is generated relative to today with a fixed seed, so it always looks recent and is the same on every restart.
- **Security proportional to the threat.** Single-user app, so an API key header instead of a full auth system. The only unauthenticated data endpoint is the widget's, which returns routine day names and training dates, nothing else.

## Running locally

Requires Java 21, Maven and Node 20+.

```bash
# Terminal 1: API on http://localhost:8080 (H2 database in backend/data/)
cd backend && mvn spring-boot:run

# Terminal 2: frontend on http://localhost:5173 (proxies /api to the backend)
cd frontend && npm install && npm run dev
```

Locally the API key is optional: if `APP_API_KEY` is empty the API is open.

To run the demo mode locally (sample data in memory, nothing written to disk):

```bash
cd backend && SPRING_PROFILES_ACTIVE=demo mvn spring-boot:run
```

Everything as in production (PostgreSQL + the single Docker image):

```bash
docker compose up --build   # http://localhost:8080, API key: cambia-esta-clave
```

### Tests

```bash
cd backend && mvn test     # domain rules + full API flows with MockMvc
cd frontend && npm test    # overload and progression rules in TypeScript
```

End-to-end tests drive a real browser (Chromium at iPhone size) through the demo: start the suggested day, log a set, finish the session and find it on today's date in the calendar. Playwright starts the backend with the `demo` profile and the built frontend by itself:

```bash
cd frontend
npx playwright install chromium   # once
npm run e2e                       # builds the frontend, starts both servers and runs e2e/
```

CI runs all three suites, the production frontend build and the Docker image build on every push and pull request to `main`.

## Deployment

Render builds the `Dockerfile` (Node stage → Maven stage → JRE-only runtime image) from `main`; the database is a free Neon PostgreSQL instance. The demo is a second free Render service built from the same repository with `SPRING_PROFILES_ACTIVE=demo` and no database variables; the main service points its "Probar la demo" button at it through `APP_DEMO_URL`. Step-by-step instructions, including the keep-alive ping and the weekly backup workflow, are in [README.es.md](README.es.md#desplegar-gratis-render--neon).

## Author

**Juan Esteban Hernández Moreno**, Systems Engineering student at Escuela Colombiana de Ingeniería Julio Garavito (Bogotá, Colombia). GitHub: [@juanhernandez2003](https://github.com/juanhernandez2003)

## License

[MIT](LICENSE)
