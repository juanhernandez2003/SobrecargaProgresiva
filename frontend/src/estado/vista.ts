// RN-41: unidad en que se muestran los pesos en toda la app. Se recuerda entre sesiones.
import { useSyncExternalStore } from 'react'
import type { Vista } from '../dominio/formato'
import { guardar, leer } from './almacen'

let vista: Vista = leer<Vista>('vista', 'original')
const oyentes = new Set<() => void>()

export function cambiarVista(v: Vista): void {
  vista = v
  guardar('vista', v)
  oyentes.forEach((f) => f())
}

export function useVista(): Vista {
  return useSyncExternalStore(
    (f) => {
      oyentes.add(f)
      return () => oyentes.delete(f)
    },
    () => vista,
  )
}
