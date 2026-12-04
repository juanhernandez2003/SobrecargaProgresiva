// Service worker: guarda la app (HTML, JS, CSS, íconos) para que abra sin red.
// La API NO se cachea aquí: la app maneja sus propios datos guardados (RN-37).
const CACHE = 'sobrecarga-v1'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/manifest.webmanifest'])).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return

  // Archivos con hash: primero la caché.
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/iconos/')) {
    e.respondWith(
      caches.match(e.request).then((r) => r || fetch(e.request).then((resp) => {
        const copia = resp.clone()
        caches.open(CACHE).then((c) => c.put(e.request, copia))
        return resp
      })),
    )
    return
  }

  // HTML y demás: primero la red (para recibir despliegues nuevos), la caché si no hay red.
  e.respondWith(
    fetch(e.request)
      .then((resp) => {
        const copia = resp.clone()
        caches.open(CACHE).then((c) => c.put(e.request, copia))
        return resp
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('/'))),
  )
})
