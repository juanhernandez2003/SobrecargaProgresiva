// RN-71: unidad de peso preferida (Ajustes). Todo campo de peso nuevo arranca en ella.
import { useSyncExternalStore } from 'react'
import type { Unidad } from '../api/tipos'
import { fijarUnidadPreferida } from '../dominio/preferencia'
import { guardar, leer } from './almacen'

// Por defecto libras: en el gym los implementos casi siempre vienen en lb
let unidad: Unidad = leer<Unidad>('unidadPreferida', 'LB') === 'KG' ? 'KG' : 'LB'
fijarUnidadPreferida(unidad)
const oyentes = new Set<() => void>()

export function cambiarUnidadPreferida(u: Unidad): void {
  unidad = u
  fijarUnidadPreferida(u)
  guardar('unidadPreferida', u)
  oyentes.forEach((f) => f())
}

export function useUnidadPreferida(): Unidad {
  return useSyncExternalStore(
    (f) => {
      oyentes.add(f)
      return () => oyentes.delete(f)
    },
    () => unidad,
  )
}
