// RN-69: peso armado con partes en distintas unidades (barra en kg + discos en lb). Se guarda como
// "20:KG+25:LB" con los números tal como se escribieron; el peso de la serie es el total en kg.
import type { Unidad } from '../api/tipos'
import { aKg, etiquetaUnidad, num } from './formato'

export interface Parte {
  valor: number
  unidad: Unidad
}

export const MAX_PARTES = 6

export function leerDesglose(texto: string | null | undefined): Parte[] | null {
  if (!texto) return null
  const partes: Parte[] = []
  for (const trozo of texto.split('+')) {
    const [v, u] = trozo.split(':').map((x) => x.trim())
    const valor = Number(v)
    const unidad = u?.toUpperCase()
    if (!Number.isFinite(valor) || valor < 0 || (unidad !== 'KG' && unidad !== 'LB')) return null
    partes.push({ valor, unidad })
  }
  return partes.length >= 2 ? partes : null
}

/** Redondeo a 4 decimales para que el texto no arrastre ruido de coma flotante. */
const limpio = (v: number) => Math.round(v * 10000) / 10000

export function escribirDesglose(partes: Parte[]): string | null {
  if (partes.length < 2) return null
  return partes.map((p) => `${limpio(p.valor)}:${p.unidad}`).join('+')
}

export function totalKg(partes: Parte[]): number {
  return partes.reduce((t, p) => t + aKg(limpio(p.valor), p.unidad), 0)
}

/** "20 kg + 25 lb" */
export function textoDesglose(partes: Parte[]): string {
  return partes.map((p) => `${num(p.valor)} ${etiquetaUnidad(p.unidad)}`).join(' + ')
}
