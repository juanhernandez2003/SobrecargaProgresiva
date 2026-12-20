import { leerDesglose, textoDesglose } from './desglose'
import type { AnteriorDto, DropDto, LadoDto, Medida, SerieDto, Unidad } from '../api/tipos'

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

// ---------- Tiempo (RN-44 a RN-46) ----------

/** 45 → '45 s', 90 → '1:30', 3725 → '1:02:05' */
export function duracion(segundos: number): string {
  const s = Math.max(0, Math.round(segundos))
  if (s < 60) return `${s} s`
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`
}

/** Texto editable de una duración: '45' o '1:30' (sin la 's', para que se pueda escribir encima). */
export function duracionEditable(segundos: number): string {
  return segundos < 60 ? String(Math.round(segundos)) : duracion(segundos)
}

/** Acepta '90', '1:30', '1,30' o '1:02:05' (coma o punto valen como ':' por el teclado del iPhone). */
export function leerDuracion(texto: string): number | null {
  const t = texto.trim().replace(/s$/i, '').trim().replace(/[.,]/g, ':')
  if (t === '') return null
  if (!/^\d+(:\d{1,2}){0,2}$/.test(t)) return null
  const partes = t.split(':').map(Number)
  if (partes.slice(1).some((p) => p >= 60)) return null
  return partes.reduce((total, p) => total * 60 + p, 0)
}

/** Cantidad de una serie según el formato: '10' reps o '1:30' de tiempo. */
export function cantidad(valor: number, medida: Medida): string {
  return medida === 'TIEMPO' ? duracion(valor) : String(valor)
}

/** '45 lb × 10', '12 reps' a peso corporal; por tiempo: '1:30' o '10 kg × 45 s'. En la unidad de la vista. */
export function textoSerie(
  s: Pick<SerieDto, 'peso' | 'reps' | 'unidad' | 'drops' | 'izquierda' | 'desglose'>, vista: Vista, medida: Medida = 'REPS',
): string {
  const tiempo = medida === 'TIEMPO'
  if (s.izquierda) return textoUnilateral(s.izquierda, s, vista, medida)
  if (s.peso === 0) return tiempo ? duracion(s.reps) : `${s.reps} reps`
  const original = unidadDe(s)
  const u = unidadVisible(vista, original)
  // RN-69: como se registró, un peso sumado se muestra por partes ("20 kg + 25 lb × 10")
  const partes = vista === 'original' ? leerDesglose(s.desglose) : null
  if (partes) return `${textoDesglose(partes)} × ${tiempo ? duracion(s.reps) : s.reps}${textoDrops(s.drops, u)}`
  // un total armado por partes no es un número "exacto" en ninguna unidad: va con un decimal
  return `${textoPeso(s.peso, u, u === original && !s.desglose)} × ${tiempo ? duracion(s.reps) : s.reps}${textoDrops(s.drops, u)}`
}

/**
 * RN-50: serie unilateral, izquierda primero. Con el mismo peso en los dos lados: "15 lb × I 12 · D 10";
 * con pesos distintos: "I 15 lb × 12 · D 10 lb × 12"; sin peso: "I 12 · D 10 reps" (o "I 0:45 · D 0:40").
 */
function textoUnilateral(izq: LadoDto, der: LadoDto, vista: Vista, medida: Medida): string {
  const tiempo = medida === 'TIEMPO'
  const cant = (n: number) => (tiempo ? duracion(n) : String(n))
  const ui = unidadDe(izq)
  const ud = unidadDe(der)
  const vi = unidadVisible(vista, ui)
  const vd = unidadVisible(vista, ud)
  if (izq.peso === 0 && der.peso === 0) return `I ${cant(izq.reps)} · D ${cant(der.reps)}${tiempo ? '' : ' reps'}`
  if (Math.abs(izq.peso - der.peso) < 1e-6 && vi === vd) {
    return `${textoPeso(der.peso, vd, vd === ud && vi === ui)} × I ${cant(izq.reps)} · D ${cant(der.reps)}`
  }
  const lado = (l: LadoDto, u: Unidad, original: Unidad) =>
    l.peso === 0 ? cant(l.reps) : `${textoPeso(l.peso, u, u === original)} × ${cant(l.reps)}`
  return `I ${lado(izq, vi, ui)} · D ${lado(der, vd, ud)}`
}

/** RN-47: las bajadas del dropset van seguidas de la serie, en la misma unidad: " → 30 × 6 → 20 × 5". */
export function textoDrops(drops: DropDto[] | null | undefined, u: Unidad): string {
  return (drops ?? []).map((d) => ` → ${numPeso(d.peso, u, unidadDe(d) === u)} × ${d.reps}`).join('')
}

/** RN-49: peso sugerido para una bajada nueva: ~20 % menos, redondeado hacia abajo al paso (2.5 kg / 5 lb). */
export function pesoBajada(previoKg: number, u: Unidad): number {
  const paso = u === 'LB' ? 5 : 2.5
  const previo = desdeKg(previoKg, u)
  let valor = Math.floor((previo * 0.8) / paso + 1e-9) * paso
  if (valor >= previo - 1e-9) valor = previo - paso
  return aKg(Math.max(0, valor), u)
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

/** RN-13: '3 series · 12–15 reps · 40 kg' (por tiempo: '3 series · 30 s–1:00 · peso corporal') */
export function resumenSeries(series: SerieDto[], vista: Vista, medida: Medida = 'REPS'): string {
  if (series.length === 0) return '–'
  // RN-50: en series unilaterales, los rangos incluyen los dos lados
  const lados = series.flatMap((s) => (s.izquierda ? [s, { ...s.izquierda }] : [s]))
  const unilateral = series.some((s) => s.izquierda)
  const reps = lados.map((s) => s.reps)
  const pesos = lados.map((s) => s.peso)
  const u = unidadDeGrupo(series, vista)
  const exacto = series.every((s) => unidadDe(s) === u && !s.desglose)
  // RN-69: si todas las series llevan el mismo peso sumado, como se registró se muestra por partes
  const desgloses = new Set(series.map((s) => s.desglose ?? ''))
  const partes = vista === 'original' && desgloses.size === 1 ? leerDesglose(series[0].desglose) : null
  const pesoTxt = partes ? textoDesglose(partes) :
    Math.max(...pesos) === 0
      ? medida === 'TIEMPO' ? 'sin peso' : 'peso corporal'
      : rango(numPeso(Math.min(...pesos), u, exacto), numPeso(Math.max(...pesos), u, exacto), etiquetaUnidad(u))
  const repsTxt =
    medida === 'TIEMPO'
      ? Math.min(...reps) === Math.max(...reps)
        ? duracion(reps[0])
        : `${duracion(Math.min(...reps))}–${duracion(Math.max(...reps))}`
      : rango(String(Math.min(...reps)), String(Math.max(...reps)), 'reps')
  const ladoTxt = unilateral ? ' por lado' : ''
  const conDrop = series.filter((s) => (s.drops ?? []).length > 0).length
  const dropTxt = conDrop === 0 ? '' : ` · ${conDrop} ${conDrop === 1 ? 'dropset' : 'dropsets'}`
  return `${series.length} ${series.length === 1 ? 'serie' : 'series'} · ${repsTxt}${ladoTxt} · ${pesoTxt}${dropTxt}`
}

export function resumenAnterior(anterior: AnteriorDto | null, vista: Vista, medida: Medida = 'REPS'): string {
  return anterior ? `${fechaCorta(anterior.fecha)} · ${resumenSeries(anterior.series, vista, medida)}` : '–'
}

/** Objetivo de un ejercicio: '8–12 reps' o '30 s–1:00'. */
export function textoObjetivo(min: number, max: number, medida: Medida = 'REPS'): string {
  if (medida === 'TIEMPO') return min === max ? duracion(min) : `${duracion(min)}–${duracion(max)}`
  return min === max ? `${min} reps` : `${min}–${max} reps`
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

/** RN-53: cronómetro del entreno en curso: "42:10" o "1:02:05". */
export function reloj(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`
}

/** RN-53: duración de un entreno terminado: "1 h 05 min", "48 min" o "menos de 1 min". */
export function duracionEntreno(segundos: number): string {
  const min = Math.round(segundos / 60)
  if (min < 1) return 'menos de 1 min'
  const h = Math.floor(min / 60)
  return h > 0 ? `${h} h ${String(min % 60).padStart(2, '0')} min` : `${min} min`
}

/** RN-55: ¿es domingo en el teléfono? */
export function esDomingo(fecha = new Date()): boolean {
  return fecha.getDay() === 0
}

const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export const MESES_LARGOS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre',
  'Octubre', 'Noviembre', 'Diciembre']
const DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

/** "6 dic 2026" */
export function fechaMedia(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  return `${d} ${MESES_CORTOS[m - 1]} ${a}`
}

/** "Domingo 6 dic 2026" */
export function fechaLarga(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  const dia = DIAS_LARGOS[new Date(a, m - 1, d).getDay()]
  return `${dia[0].toUpperCase()}${dia.slice(1)} ${fechaMedia(iso)}`
}

/** "2026-12" → "Diciembre 2026" */
export function mesAnio(clave: string): string {
  const [a, m] = clave.split('-').map(Number)
  return `${MESES_LARGOS[m - 1]} ${a}`
}

export const mesCorto = (m: number) => MESES_CORTOS[m][0].toUpperCase() + MESES_CORTOS[m].slice(1)

/** "350 KB", "2.4 MB", "1 GB" */
export function tamano(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  if (bytes < 1024 * 1024 * 1024) return `${num(Math.round(bytes / 1024 / 1024 * 10) / 10)} MB`
  return `${num(Math.round(bytes / 1024 / 1024 / 1024 * 10) / 10)} GB`
}

/** "3 días", "5 semanas", "4 meses", "1 año" (aproximado, para comparar fotos) */
export function lapso(dias: number): string {
  if (dias < 14) return `${dias} ${dias === 1 ? 'día' : 'días'}`
  if (dias < 60) return `${Math.round(dias / 7)} semanas`
  if (dias < 365) return `${Math.round(dias / 30.4)} meses`
  const anios = Math.round((dias / 365) * 10) / 10
  return `${num(anios)} ${anios === 1 ? 'año' : 'años'}`
}
