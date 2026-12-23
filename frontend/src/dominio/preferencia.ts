// RN-71: unidad de peso preferida. La fija estado/unidadPreferida.ts (que la guarda en el teléfono); aquí
// solo se lee, para que el formato y la precarga no dependan de React.
import type { Unidad } from '../api/tipos'

let preferida: Unidad = 'LB'

export const unidadPreferida = (): Unidad => preferida

export function fijarUnidadPreferida(u: Unidad): void {
  preferida = u
}
