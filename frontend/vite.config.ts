import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// En desarrollo, /api se redirige al backend de Spring Boot (puerto 8080).
// En producción, Spring Boot sirve este build y la API desde el mismo origen.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': 'http://localhost:8080' },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'], // las pruebas de e2e/ las corre Playwright, no Vitest
  },
})
