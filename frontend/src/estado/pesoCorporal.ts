// RN-54 y RN-55: peso corporal. Como la sesión (RN-36), se guarda primero en el teléfono y se envía con la cola.
import { useSyncExternalStore } from 'react'
import { api } from '../api/cliente'
import type { PesoCorporalDto, Unidad } from '../api/tipos'
import { esDomingo, hoyIso } from '../dominio/formato'
import { guardar, leer } from './almacen'
import { encolar, pendientes } from './cola'

/** RN-54: entre 20 y 400 kg. */
export const PESO_CORPORAL_MIN_KG = 20
export const PESO_CORPORAL_MAX_KG = 400

let pesos: PesoCorporalDto[] = leer<PesoCorporalDto[]>('pesosCorporales', [])
const oyentes = new Set<() => void>()

function cambiar(nuevos: PesoCorporalDto[]) {
  pesos = [...nuevos].sort((a, b) => b.fecha.localeCompare(a.fecha))
  guardar('pesosCorporales', pesos)
  oyentes.forEach((f) => f())
}

/** Más reciente primero. */
export function usePesosCorporales(): PesoCorporalDto[] {
  return useSyncExternalStore(
    (f) => {
      oyentes.add(f)
      return () => oyentes.delete(f)
    },
    () => pesos,
  )
}

/** Trae el historial del servidor; si hay cambios sin enviar, se queda con lo del teléfono. */
export async function cargarPesosCorporales(): Promise<void> {
  const lista = await api.get<PesoCorporalDto[]>('/api/peso-corporal')
  if (pendientes() === 0) cambiar(lista)
}

export function guardarPesoCorporal(fecha: string, pesoKg: number, unidad: Unidad): void {
  cambiar([...pesos.filter((p) => p.fecha !== fecha), { fecha, peso: pesoKg, unidad }])
  encolar({
    metodo: 'PUT', ruta: `/api/peso-corporal/${fecha}`, cuerpo: { peso: pesoKg, unidad },
    descripcion: `Peso corporal del ${fecha}`,
  })
}

export function borrarPesoCorporal(fecha: string): void {
  cambiar(pesos.filter((p) => p.fecha !== fecha))
  encolar({ metodo: 'DELETE', ruta: `/api/peso-corporal/${fecha}`, descripcion: `Borrar peso del ${fecha}` })
}

const CLAVE_OMITIDO = 'recordatorioPeso.omitido'

/**
 * RN-55: el domingo, al abrir la app, se pide el peso si hoy no hay registro y no se pospuso hoy.
 * No interrumpe una sesión en curso.
 */
export function tocaRecordatorio(lista: PesoCorporalDto[], hayaSesion: boolean, hoy = new Date()): boolean {
  if (hayaSesion || !esDomingo(hoy)) return false
  const fecha = hoyIso(hoy)
  return !lista.some((p) => p.fecha === fecha) && leer<string | null>(CLAVE_OMITIDO, null) !== fecha
}

export function posponerRecordatorio(hoy = new Date()): void {
  guardar(CLAVE_OMITIDO, hoyIso(hoy))
}
