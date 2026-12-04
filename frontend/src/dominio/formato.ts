import type { AnteriorDto, SerieDto, Unidad } from '../api/tipos'

/** RN-12: '2026-11-27' → '27/11' */
export function fechaCorta(iso: string): string {
  const [, m, d] = iso.split('-')
  return `${Number(d)}/${Number(m)}`
}

/** Fecha local del teléfono como 'YYYY-MM-DD' (RN-38). */
export function hoyIso(fecha = new Date()): string {
  const y = fecha.getFullYear()
  const m = String(fecha.getMonth() + 1).padStart(2, '0')
  const d = String(fecha.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 90 → '1:30' */
export function mmss(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** 40 → '40', 22.5 → '22.5' (máximo 2 decimales) */
export function num(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100)
}

/** Acepta coma o punto (el teclado decimal del iPhone en español usa coma). */
export function leerNumero(texto: string): number | null {
  const limpio = texto.trim().replace(',', '.')
  if (limpio === '') return null
  const n = Number(limpio)
  return Number.isFinite(n) ? n : null
}

// ---------- Unidades (RN-39 a RN-42) ----------

/** Cómo se muestran los pesos: como se registraron, o todos en kg o en lb. */
export type Vista = 'original' | Unidad

/** 1 lb = 0.45359237 kg (definición exacta). */
export const KG_POR_LB = 0.45359237

export const unidadDe = (s: { unidad?: Unidad | null }): Unidad => s.unidad ?? 'KG'
export const desdeKg = (pesoKg: number, u: Unidad) => (u === 'LB' ? pesoKg / KG_POR_LB : pesoKg)
export const aKg = (valor: number, u: Unidad) => (u === 'LB' ? valor * KG_POR_LB : valor)
export const etiquetaUnidad = (u: Unidad) => (u === 'LB' ? 'lb' : 'kg')
export const otraUnidad = (u: Unidad): Unidad => (u === 'LB' ? 'KG' : 'LB')
export const unidadVisible = (vista: Vista, original: Unidad): Unidad => (vista === 'original' ? original : vista)

/**
 * RN-41: número de un peso en la unidad pedida. En la unidad en que se registró se muestra tal cual
 * (`exacto`); convertido, con un decimal.
 */
export function numPeso(pesoKg: number, u: Unidad, exacto: boolean): string {
  const v = desdeKg(pesoKg, u)
  return num(exacto ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10)
}

export const textoPeso = (pesoKg: number, u: Unidad, exacto: boolean) => `${numPeso(pesoKg, u, exacto)} ${etiquetaUnidad(u)}`

/** '45 lb × 10' o '12 reps' a peso corporal, en la unidad de la vista. */
export function textoSerie(s: Pick<SerieDto, 'peso' | 'reps' | 'unidad'>, vista: Vista): string {
  if (s.peso === 0) return `${s.reps} reps`
  const original = unidadDe(s)
  const u = unidadVisible(vista, original)
  return `${textoPeso(s.peso, u, u === original)} × ${s.reps}`
}

/** Unidad en que se muestra un grupo de series: la de la vista, o la común si es 'original' (kg si se mezclan). */
export function unidadDeGrupo(series: Pick<SerieDto, 'unidad'>[], vista: Vista): Unidad {
  if (vista !== 'original') return vista
  const unidades = new Set(series.map(unidadDe))
  return unidades.size === 1 ? [...unidades][0] : 'KG'
}

function rango(min: string, max: string, unidad: string): string {
  return min === max ? `${min} ${unidad}` : `${min}–${max} ${unidad}`
}

/** RN-13: '3 series · 12–15 reps · 40 kg' */
export function resumenSeries(series: SerieDto[], vista: Vista): string {
  if (series.length === 0) return '–'
  const reps = series.map((s) => s.reps)
  const pesos = series.map((s) => s.peso)
  const u = unidadDeGrupo(series, vista)
  const exacto = series.every((s) => unidadDe(s) === u)
  const pesoTxt =
    Math.max(...pesos) === 0
      ? 'peso corporal'
      : rango(numPeso(Math.min(...pesos), u, exacto), numPeso(Math.max(...pesos), u, exacto), etiquetaUnidad(u))
  const repsTxt = rango(String(Math.min(...reps)), String(Math.max(...reps)), 'reps')
  return `${series.length} ${series.length === 1 ? 'serie' : 'series'} · ${repsTxt} · ${pesoTxt}`
}

export function resumenAnterior(anterior: AnteriorDto | null, vista: Vista): string {
  return anterior ? `${fechaCorta(anterior.fecha)} · ${resumenSeries(anterior.series, vista)}` : '–'
}

/** Color de un día de rutina según su nombre (Push, Pull, Legs…). */
export function colorDia(nombre: string): string {
  const n = nombre.toLowerCase()
  if (n.includes('push') || n.includes('empuje')) return 'var(--push)'
  if (n.includes('pull') || n.includes('jal') || n.includes('tir')) return 'var(--pull)'
  if (n.includes('leg') || n.includes('pierna')) return 'var(--legs)'
  const paleta = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)']
  let h = 0
  for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return paleta[h % paleta.length]
}

/** UUID que funciona también fuera de HTTPS (randomUUID solo existe en contextos seguros). */
export function uuid(): string {
  if (typeof crypto.randomUUID === 'function' && window.isSecureContext) return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}
