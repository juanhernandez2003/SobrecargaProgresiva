// Un valor observable guardado en el teléfono (como la sesión), para usarlo con useSyncExternalStore.
import { useSyncExternalStore } from 'react'
import { guardar, leer } from './almacen'

export interface Tienda<T> {
  obtener: () => T
  poner: (v: T) => void
  usar: () => T
}

export function crearTienda<T>(clave: string | null, inicial: T): Tienda<T> {
  let valor: T = clave ? leer<T>(clave, inicial) : inicial
  const oyentes = new Set<() => void>()
  const suscribir = (f: () => void) => {
    oyentes.add(f)
    return () => {
      oyentes.delete(f)
    }
  }
  return {
    obtener: () => valor,
    poner: (v: T) => {
      valor = v
      if (clave) guardar(clave, v)
      oyentes.forEach((f) => f())
    },
    usar: () => useSyncExternalStore(suscribir, () => valor),
  }
}
