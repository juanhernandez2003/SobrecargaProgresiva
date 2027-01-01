import { defineConfig, devices } from '@playwright/test'

// Pruebas de punta a punta: un navegador de verdad recorre la app contra el backend en modo demo
// (datos de ejemplo en memoria, sin clave). Playwright levanta los dos servidores solo:
//  1) el backend de Spring Boot con el perfil demo en :8080
//  2) el front ya compilado con `vite preview` en :4173, que reenvía /api a :8080 (misma regla que en desarrollo)
const enCI = !!process.env.CI

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false, // la demo es una sola base en memoria: las pruebas van en orden
  workers: 1,
  // Sin reintentos: un intento fallido deja la sesión abierta en la demo y el reintento ya no partiría de cero
  retries: 0,
  reporter: enCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    // Tamaño de un iPhone: la app está pensada para el teléfono
    ...devices['iPhone 13'],
    browserName: 'chromium',
    locale: 'es-CO',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'mvn -q -B -ntp spring-boot:run -Dspring-boot.run.profiles=demo',
      cwd: '../backend',
      url: 'http://localhost:8080/api/salud',
      timeout: 240_000,
      reuseExistingServer: !enCI,
    },
    {
      command: 'vite preview --port 4173 --strictPort', // npm run e2e deja node_modules/.bin en el PATH,
      url: 'http://localhost:4173',
      timeout: 60_000,
      reuseExistingServer: !enCI,
    },
  ],
})
