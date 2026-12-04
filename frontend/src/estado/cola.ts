// RN-36: cola de cambios hacia el servidor. Todo cambio de la sesión se guarda primero en el teléfono
// y se envía en orden. Si falla por red se reintenta; si el servidor lo rechaza por inválido, se descarta.
import { ErrorApi, pedir } from '../api/cliente'
import { uuid } from '../dominio/formato'
import { guardar, leer } from './almacen'

export interface Operacion {
  id: string
  metodo: 'PUT' | 'POST' | 'DELETE'
  ruta: string
  cuerpo?: unknown
  descripcion: string
}

export interface ErrorSincronizacion {
  fecha: string
  descripcion: string
  mensaje: string
}

let cola: Operacion[] = leer<Operacion[]>('cola', [])
let procesando = false
let intentosFallidos = 0
let reintento: ReturnType<typeof setTimeout> | null = null
const oyentes = new Set<() => void>()

function persistir() {
  guardar('cola', cola)
  oyentes.forEach((f) => f())
}

export function pendientes(): number {
  return cola.length
}

export function suscribirCola(f: () => void): () => void {
  oyentes.add(f)
  return () => oyentes.delete(f)
}

export function errores(): ErrorSincronizacion[] {
  return leer<ErrorSincronizacion[]>('errores', [])
}

export function limpiarErrores(): void {
  guardar('errores', [])
  oyentes.forEach((f) => f())
}

function anotarError(op: Operacion, mensaje: string) {
  const lista = [{ fecha: new Date().toISOString(), descripcion: op.descripcion, mensaje }, ...errores()].slice(0, 20)
  guardar('errores', lista)
}

export function encolar(op: Omit<Operacion, 'id'>): void {
  cola = [...cola, { ...op, id: uuid() }]
  persistir()
  void procesar()
}

export async function procesar(): Promise<void> {
  if (procesando) return
  procesando = true
  if (reintento) {
    clearTimeout(reintento)
    reintento = null
  }
  try {
    while (cola.length > 0) {
      const op = cola[0]
      try {
        await pedir(op.metodo, op.ruta, op.cuerpo, 20000)
      } catch (e) {
        const err = e instanceof ErrorApi ? e : new ErrorApi(0, String(e), true)
        const borrarInexistente = err.status === 404 && op.metodo === 'DELETE'
        // Un 5xx persistente (error del servidor, no un servidor dormido) no debe bloquear la cola para siempre.
        const servidorRoto = err.status >= 500 && intentosFallidos >= 8
        if (!servidorRoto && (err.red || err.status === 401 || err.status === 408 || err.status === 429)) {
          // Se reintenta más tarde: 2 s, 5 s, 10 s, 30 s, 60 s…
          if (err.status !== 401) programarReintento()
          return
        }
        if (!borrarInexistente) anotarError(op, err.message)
      }
      cola = cola.slice(1)
      intentosFallidos = 0
      persistir()
    }
  } finally {
    procesando = false
  }
}

function programarReintento() {
  const esperas = [2000, 5000, 10000, 30000, 60000]
  const espera = esperas[Math.min(intentosFallidos, esperas.length - 1)]
  intentosFallidos++
  reintento = setTimeout(() => void procesar(), espera)
}

/** Espera a que la cola se vacíe (o hasta `ms`). Devuelve true si quedó vacía. */
export async function esperarCola(ms = 8000): Promise<boolean> {
  const fin = Date.now() + ms
  void procesar()
  while (cola.length > 0 && Date.now() < fin) {
    await new Promise((r) => setTimeout(r, 250))
  }
  return cola.length === 0
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => void procesar())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void procesar()
  })
}
