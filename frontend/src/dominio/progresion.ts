// RN-66: sugerencia antes de empezar (doble progresión) y RN-67: estancamiento.
import type { PlanEjercicio, SerieDto, Unidad } from '../api/tipos'
import { escribirDesglose, leerDesglose } from './desglose'
import { aKg, desdeKg, unidadDe } from './formato'

/** Lo que sube o baja el peso: un disco de 2.5 kg o de 5 lb. */
export const PASO_PESO: Record<Unidad, number> = { KG: 2.5, LB: 5 }
/** En ejercicios por tiempo la meta sube de 5 en 5 segundos. */
export const PASO_SEGUNDOS = 5
/** RN-67: desde cuántas sesiones seguidas sin sobrecarga se avisa. */
export const SESIONES_ESTANCADO = 3

const EPS = 1e-6

export type TipoSugerencia = 'subir' | 'mantener' | 'tope' | 'descarga'

export interface Sugerencia {
  tipo: TipoSugerencia
  /** Peso de trabajo de la vez pasada (kg) y su unidad. */
  pesoAnteriorKg: number
  unidad: Unidad
  /** Peso de trabajo sugerido para hoy (kg). Igual al anterior al mantener. */
  pesoKg: number
  /** Meta de reps (o segundos) por serie (índice n − 1). En unilateral, del lado derecho. */
  metas: number[]
  metasIzq: number[] | null
  /** Qué series fueron con el peso de trabajo: esas cambian de peso al subir o al bajar. */
  deTrabajo: boolean[]
  /** RN-69: si el peso de trabajo se armó por partes, cómo queda hoy ("20:LB+10:KG"). */
  desglose: string | null
}

/** Peso de una serie: el mayor de sus lados (RN-51). */
const pesoDe = (s: SerieDto) => Math.max(s.peso, s.izquierda?.peso ?? 0)

/** RN-66: peso con un disco más, en la unidad en que se registró. */
export function pesoMas(pesoKg: number, u: Unidad): number {
  return aKg(desdeKg(pesoKg, u) + PASO_PESO[u], u)
}

/** RN-67: 10 % menos, redondeado hacia abajo al paso (2.5 kg o 5 lb), y siempre al menos un paso menos. */
export function pesoDescarga(pesoKg: number, u: Unidad): number {
  const valor = desdeKg(pesoKg, u)
  const paso = PASO_PESO[u]
  let nuevo = Math.floor((valor * 0.9) / paso + 1e-9) * paso
  if (nuevo > valor - paso + 1e-9) nuevo = valor - paso
  return aKg(Math.max(0, nuevo), u)
}

/**
 * RN-66 (doble progresión), con la sesión anterior y el rango objetivo:
 * - Si en todas las series con el peso de trabajo llegaste al tope del rango, toca subir un disco y la meta
 *   vuelve al mínimo del rango.
 * - Si no, mismo peso y una rep más por serie (5 s más por tiempo), sin pasar del tope.
 * - A peso corporal (o sin peso) en el tope: ya no se progresa con reps; se avisa para agregar peso o subir el rango.
 * Con `descarga` (RN-67, elegido por el usuario): 10 % menos de peso y la meta es el tope del rango.
 * Sin sesión anterior no hay sugerencia (RN-27).
 */
export function sugerencia(p: PlanEjercicio, descarga = false): Sugerencia | null {
  const series = p.anterior?.series ?? []
  if (series.length === 0) return null
  const tiempo = p.medida === 'TIEMPO'
  const inc = tiempo ? PASO_SEGUNDOS : 1
  const tope = p.repsMax
  const pesoTrabajo = Math.max(...series.map(pesoDe))
  const deTrabajo = series.map((s) => Math.abs(pesoDe(s) - pesoTrabajo) < EPS)
  const referencia = series.find((_, i) => deTrabajo[i])!
  const unidad = unidadDe(referencia)
  const unilateral = series.some((s) => s.izquierda)
  const repsDe = (s: SerieDto) => (s.izquierda ? [s.reps, s.izquierda.reps] : [s.reps])
  const alTope = series.every((s, i) => !deTrabajo[i] || repsDe(s).every((r) => r >= tope))
  const masUna = (r: number) => (r >= tope ? r : Math.min(r + inc, tope))

  let tipo: TipoSugerencia
  let pesoKg = pesoTrabajo
  let meta: (r: number, i: number) => number
  if (descarga && pesoTrabajo > EPS) {
    tipo = 'descarga'
    pesoKg = pesoDescarga(pesoTrabajo, unidad)
    meta = (r, i) => (deTrabajo[i] ? tope : r)
  } else if (alTope && pesoTrabajo > EPS) {
    tipo = 'subir'
    pesoKg = pesoMas(pesoTrabajo, unidad)
    meta = (r, i) => (deTrabajo[i] ? p.repsMin : r)
  } else if (alTope) {
    tipo = 'tope'
    meta = (r) => r + inc
  } else {
    tipo = 'mantener'
    meta = (r) => masUna(r)
  }
  // RN-69: con pesos sumados, el disco de más va en la última parte; la descarga ya no se arma por partes
  const partes = tipo === 'descarga' ? null : leerDesglose(referencia.desglose)
  const ultima = partes?.[partes.length - 1]
  const desglose = !partes || !ultima ? null
    : escribirDesglose(tipo === 'subir'
      ? [...partes.slice(0, -1), { ...ultima, valor: ultima.valor + PASO_PESO[ultima.unidad] }]
      : partes)
  return {
    tipo, pesoAnteriorKg: pesoTrabajo, unidad, pesoKg, desglose,
    metas: series.map((s, i) => meta(s.reps, i)),
    metasIzq: unilateral ? series.map((s, i) => meta(s.izquierda?.reps ?? s.reps, i)) : null,
    deTrabajo,
  }
}

/**
 * RN-66: peso precargado de la serie n según la sugerencia: al subir, un disco más que esa serie la vez pasada
 * (en su unidad); en descarga, 10 % menos. Las series que no fueron con el peso de trabajo no cambian.
 * Devuelve null si la sugerencia no cambia el peso de esa serie.
 */
export function pesoSegunSugerencia(s: Sugerencia | null, n: number, pesoKg: number, u: Unidad): number | null {
  if (!s || !s.deTrabajo[n - 1] || pesoKg < EPS) return null
  if (s.tipo === 'subir') return pesoMas(pesoKg, u)
  if (s.tipo === 'descarga') return pesoDescarga(pesoKg, u)
  return null
}

/** RN-67 */
export function estancado(p: PlanEjercicio): boolean {
  return (p.sesionesSinSobrecarga ?? 0) >= SESIONES_ESTANCADO
}
