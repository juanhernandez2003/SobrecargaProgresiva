// Sesión en curso. Vive en el teléfono (RN-36, RN-37): cada acción actualiza el estado local al instante,
// lo guarda en localStorage y encola el cambio para el servidor.
import { useSyncExternalStore } from 'react'
import type { DiaCiclo, DropDto, LadoDto, Medida, PlanEjercicio, SerieDto, SesionActivaDto, Unidad } from '../api/tipos'
import { hoyIso, uuid } from '../dominio/formato'
import { guardar, leer } from './almacen'
import { encolar } from './cola'

export type Fase = 'previa' | 'serie' | 'descanso' | 'evaluacion'

export interface EjercicioActual {
  ejercicioId: string
  fase: Fase
  /** RN-21: instante (ms) en que empezó el descanso. */
  descansoInicio: number | null
  /** Serie a la que se le asignará el descanso (RN-22). */
  serieDescansoId: string | null
}

export interface SesionLocal {
  id: string
  diaRutinaId: string
  diaNombre: string
  diaPosicion: number
  fecha: string
  iniciadaEn: number
  plan: PlanEjercicio[]
  series: SerieDto[]
  terminados: string[]
  actual: EjercicioActual | null
  /** RN-53: ms del primer "Empezar" de un ejercicio. */
  entrenoInicio?: number | null
  /** RN-53: ms en que se terminó el último ejercicio. */
  entrenoFin?: number | null
  /** RN-64: última serie registrada (para saber desde cuándo corre el descanso entre ejercicios). */
  ultimaSerie?: { ejercicioId: string; en: number } | null
  /** RN-64: descanso entre ejercicios en marcha: desde la última serie del ejercicio `tras`. */
  transicion?: { desde: number; tras: string } | null
  /** RN-64: descanso ya medido (al tocar "Empezar"), que se guarda con la primera serie de ese ejercicio. */
  transicionPendiente?: { ejercicioId: string; desde: number; hasta: number; tras: string } | null
  /** RN-67: ejercicios en los que hoy se eligió bajar 10 % el peso. */
  descargas?: string[]
}

/** Lo último terminado en este teléfono, para el calendario y el día sugerido mientras se sincroniza. */
export interface UltimaFinalizada {
  sesionId: string
  fecha: string
  diaRutinaId: string
  diaNombre: string
  finalizadaEn: number
  /** RN-53: duración del entreno en segundos, si se empezó algún ejercicio. */
  entrenoSeg?: number | null
}

/** RN-24 */
export const DESCANSO_MAXIMO_SEG = 30 * 60

let estado: SesionLocal | null = leer<SesionLocal | null>('sesion', null)
const oyentes = new Set<() => void>()

function cambiar(nuevo: SesionLocal | null) {
  estado = nuevo
  guardar('sesion', nuevo)
  oyentes.forEach((f) => f())
}

export function sesionActual(): SesionLocal | null {
  return estado
}

export function useSesion(): SesionLocal | null {
  return useSyncExternalStore(
    (f) => {
      oyentes.add(f)
      return () => oyentes.delete(f)
    },
    () => estado,
  )
}

// ---------- Consultas puras sobre el estado ----------

/** RN-14: series planeadas = las de la sesión anterior (con adicionales) o las series objetivo. */
export function planeadas(p: PlanEjercicio): number {
  return p.anterior ? p.anterior.series.length : p.seriesObjetivo
}

export function seriesDe(s: SesionLocal, ejercicioId: string): SerieDto[] {
  return s.series.filter((x) => x.ejercicioId === ejercicioId).sort((a, b) => a.numero - b.numero)
}

/** RN-53: hay un ejercicio en marcha (no solo abierto en su pantalla previa). */
export function hayEjercicioEnCurso(s: SesionLocal): boolean {
  return !!s.actual && s.actual.fase !== 'previa'
}

/**
 * RN-53: segundos de entreno, del primer "Empezar" de un ejercicio al final del último; corre mientras haya un
 * ejercicio en marcha o ninguno se haya terminado. Null si aún no se empezó ninguno.
 */
export function segundosEntreno(s: SesionLocal, ahora = Date.now()): number | null {
  if (!s.entrenoInicio) return null
  const corriendo = hayEjercicioEnCurso(s) || !s.entrenoFin
  return Math.max(0, ((corriendo ? ahora : s.entrenoFin!) - s.entrenoInicio) / 1000)
}

/** RN-64: segundos del descanso entre ejercicios en marcha, o null si no hay. */
export function segundosTransicion(s: SesionLocal, ahora = Date.now()): number | null {
  return s.transicion ? Math.max(0, (ahora - s.transicion.desde) / 1000) : null
}

/** RN-64: el siguiente ejercicio sugerido: el primero del plan que no esté terminado (ni sea el que acabó). */
export function siguienteEjercicio(s: SesionLocal): PlanEjercicio | null {
  return s.plan.find((p) => !s.terminados.includes(p.ejercicioId) && p.ejercicioId !== s.transicion?.tras) ?? null
}

export type EstadoEjercicio = 'pendiente' | 'en_curso' | 'terminado'

export function estadoEjercicio(s: SesionLocal, ejercicioId: string): EstadoEjercicio {
  if (s.actual?.ejercicioId === ejercicioId && s.actual.fase !== 'previa') return 'en_curso'
  if (s.terminados.includes(ejercicioId)) return 'terminado'
  if (seriesDe(s, ejercicioId).length > 0) return 'en_curso'
  return 'pendiente'
}

// ---------- Acciones ----------

function cuerpoSerie(x: SerieDto) {
  return {
    sesionId: x.sesionId, ejercicioId: x.ejercicioId, numero: x.numero, peso: x.peso, reps: x.reps,
    descansoSeg: x.descansoSeg, adicional: x.adicional, unidad: x.unidad ?? 'KG',
    drops: (x.drops ?? []).map((d) => ({ peso: d.peso, reps: d.reps, unidad: d.unidad ?? 'KG' })),
    izquierda: x.izquierda ? { peso: x.izquierda.peso, reps: x.izquierda.reps, unidad: x.izquierda.unidad ?? 'KG' } : null,
    transicionSeg: x.transicionSeg ?? null,
    desglose: x.desglose ?? null,
  }
}

function enviarSerie(x: SerieDto, descripcion: string) {
  encolar({ metodo: 'PUT', ruta: `/api/series/${x.id}`, cuerpo: cuerpoSerie(x), descripcion })
}

/** RN-08: empezar una sesión del día confirmado. */
export function iniciarSesion(dia: DiaCiclo, plan: PlanEjercicio[]): void {
  const id = uuid()
  const ahora = Date.now()
  const fecha = hoyIso()
  cambiar({
    id, diaRutinaId: dia.id, diaNombre: dia.nombre, diaPosicion: dia.posicion, fecha, iniciadaEn: ahora,
    plan, series: [], terminados: [], actual: null,
  })
  encolar({
    metodo: 'PUT', ruta: `/api/sesiones/${id}`,
    cuerpo: { diaRutinaId: dia.id, fecha, iniciadaEn: new Date(ahora).toISOString() },
    descripcion: `Empezar sesión ${dia.nombre}`,
  })
}

/** Reconstruye en el teléfono una sesión que el servidor tiene en curso (p. ej. si se borró el almacenamiento). */
export function restaurarSesion(activa: SesionActivaDto, dia: DiaCiclo, planDia: PlanEjercicio[]): void {
  // RN-68: las sustituciones de la sesión reemplazan al ejercicio original en el plan
  const plan = planDia.map((p) => {
    const x = (activa.sustituciones ?? []).find((y) => y.ejercicioOriginalId === p.ejercicioId)
    return x ? planDeSustituto(p, { ejercicioId: x.ejercicioId, nombre: x.nombre, medida: x.medida ?? 'REPS', unilateral: !!x.unilateral }) : p
  })
  cambiar({
    id: activa.id, diaRutinaId: dia.id, diaNombre: dia.nombre, diaPosicion: dia.posicion, fecha: activa.fecha,
    iniciadaEn: Date.parse(activa.iniciadaEn), plan, series: activa.series, actual: null,
    terminados: plan
      .filter((p) => activa.series.filter((x) => x.ejercicioId === p.ejercicioId).length >= planeadas(p))
      .map((p) => p.ejercicioId),
  })
}

export function abrirEjercicio(ejercicioId: string): void {
  if (!estado) return
  if (estado.actual?.ejercicioId === ejercicioId) return
  // RN-23: cambiar de ejercicio descarta un descanso en marcha.
  cambiar({ ...estado, actual: { ejercicioId, fase: 'previa', descansoInicio: null, serieDescansoId: null } })
}

export function empezarSeries(): void {
  if (!estado?.actual) return
  const ahora = Date.now()
  const id = estado.actual.ejercicioId
  const t = estado.transicion
  cambiar({
    ...estado,
    // RN-53: el primer "Empezar" arranca el tiempo de entreno
    entrenoInicio: estado.entrenoInicio ?? ahora,
    // RN-64: "Empezar" en otro ejercicio detiene el descanso entre ejercicios; reabrir el mismo lo descarta
    transicion: null,
    transicionPendiente: t && t.tras !== id ? { ejercicioId: id, desde: t.desde, hasta: ahora, tras: t.tras } : null,
    actual: { ...estado.actual, fase: 'serie' },
  })
}

/**
 * RN-19: guarda la serie y arranca el descanso en un toque; en la última planeada pasa a evaluación.
 * RN-39: `pesoKg` siempre en kg; `unidad` es la unidad en que se registró. RN-47: `drops` = bajadas del dropset.
 * RN-50: en una serie unilateral, peso/reps/unidad son del lado derecho e `izquierda` el otro lado.
 */
export function registrarSerie(
  pesoKg: number, reps: number, unidad: Unidad, drops: DropDto[] = [], izquierda: LadoDto | null = null,
  desglose: string | null = null,
): void {
  if (!estado?.actual) return
  const p = estado.plan.find((x) => x.ejercicioId === estado!.actual!.ejercicioId)
  if (!p) return
  const hechas = seriesDe(estado, p.ejercicioId)
  const numero = hechas.length + 1
  // RN-64: la primera serie tras "Empezar" lleva el descanso entre ejercicios (más de 30 min = olvido, sin dato)
  const pendiente = estado.transicionPendiente?.ejercicioId === p.ejercicioId ? estado.transicionPendiente : null
  const transicionSeg = pendiente ? Math.round((pendiente.hasta - pendiente.desde) / 1000) : null
  const serie: SerieDto = {
    id: uuid(), sesionId: estado.id, ejercicioId: p.ejercicioId, numero, peso: pesoKg, reps, descansoSeg: null,
    adicional: numero > planeadas(p), unidad, drops, izquierda, desglose,
    transicionSeg: transicionSeg !== null && transicionSeg <= DESCANSO_MAXIMO_SEG ? transicionSeg : null,
  }
  const ultimaPlaneadaOMas = numero >= planeadas(p)
  cambiar({
    ...estado,
    series: [...estado.series, serie],
    ultimaSerie: { ejercicioId: p.ejercicioId, en: Date.now() },
    transicionPendiente: pendiente ? null : estado.transicionPendiente ?? null,
    // RN-33: una serie nueva reabre un ejercicio que estaba terminado
    terminados: estado.terminados.filter((e) => e !== p.ejercicioId),
    actual: ultimaPlaneadaOMas
      ? { ...estado.actual, fase: 'evaluacion', descansoInicio: null, serieDescansoId: null }
      : { ...estado.actual, fase: 'descanso', descansoInicio: Date.now(), serieDescansoId: serie.id },
  })
  enviarSerie(serie, `Serie ${numero} de ${p.nombre}`)
}

/** RN-22 y RN-24: para el cronómetro y guarda el descanso en la serie anterior. */
export function terminarDescanso(): void {
  if (!estado?.actual || estado.actual.fase !== 'descanso') return
  const { descansoInicio, serieDescansoId } = estado.actual
  let series = estado.series
  if (descansoInicio && serieDescansoId) {
    const seg = Math.round((Date.now() - descansoInicio) / 1000)
    const valor = seg > DESCANSO_MAXIMO_SEG ? null : seg
    series = series.map((x) => (x.id === serieDescansoId ? { ...x, descansoSeg: valor } : x))
    const actualizada = series.find((x) => x.id === serieDescansoId)
    if (actualizada) enviarSerie(actualizada, `Descanso tras serie ${actualizada.numero}`)
  }
  cambiar({ ...estado, series, actual: { ...estado.actual, fase: 'serie', descansoInicio: null, serieDescansoId: null } })
}

/** RN-30: la serie adicional empieza por el descanso de la última serie. */
export function serieAdicional(): void {
  if (!estado?.actual) return
  const hechas = seriesDe(estado, estado.actual.ejercicioId)
  const ultima = hechas[hechas.length - 1]
  cambiar({
    ...estado,
    actual: { ...estado.actual, fase: 'descanso', descansoInicio: Date.now(), serieDescansoId: ultima?.id ?? null },
  })
}

/** RN-23 y RN-33: termina el ejercicio actual; sin series vuelve a pendiente. */
export function terminarEjercicio(): void {
  if (!estado?.actual) return
  const id = estado.actual.ejercicioId
  const conSeries = seriesDe(estado, id).length > 0
  const ahora = Date.now()
  const pend = estado.transicionPendiente
  cambiar({
    ...estado,
    terminados: conSeries ? [...estado.terminados.filter((e) => e !== id), id] : estado.terminados,
    // RN-64: el descanso entre ejercicios corre desde la última serie de este ejercicio. Si se termina sin
    // series, el descanso que venía corriendo sigue como si no se hubiera empezado.
    // Terminar un ejercicio en el que no se agregó nada (p. ej. uno ya hecho) no reinicia el descanso.
    transicion: conSeries
      ? estado.ultimaSerie?.ejercicioId === id
        ? { desde: estado.ultimaSerie.en, tras: id }
        : estado.transicion ?? { desde: ahora, tras: id }
      : pend?.ejercicioId === id ? { desde: pend.desde, tras: pend.tras } : estado.transicion ?? null,
    transicionPendiente: !conSeries && pend?.ejercicioId === id ? null : pend ?? null,
    // RN-53: terminar un ejercicio con series marca el final del entreno (hasta que se termine otro)
    entrenoFin: conSeries ? Date.now() : estado.entrenoFin ?? null,
    actual: null,
  })
}

/** Salir a la lista sin terminar el ejercicio (el descanso sigue corriendo). */
export function volverALista(): void {
  if (!estado?.actual) return
  if (estado.actual.fase === 'previa') cambiar({ ...estado, actual: null })
}

/** RN-20 (y RN-47: también se corrigen, agregan o quitan bajadas del dropset). */
export function editarSerie(
  id: string, pesoKg: number, reps: number, unidad: Unidad, drops: DropDto[] = [], izquierda: LadoDto | null = null,
  desglose: string | null = null,
): void {
  if (!estado) return
  const series = estado.series.map((x) => (x.id === id ? { ...x, peso: pesoKg, reps, unidad, drops, izquierda, desglose } : x))
  cambiar({ ...estado, series })
  const s = series.find((x) => x.id === id)
  if (s) enviarSerie(s, `Corregir serie ${s.numero}`)
}

/** RN-20: borra y renumera las siguientes del mismo ejercicio. */
export function borrarSerie(id: string): void {
  if (!estado) return
  const borrada = estado.series.find((x) => x.id === id)
  if (!borrada) return
  const series = estado.series
    .filter((x) => x.id !== id)
    .map((x) =>
      x.ejercicioId === borrada.ejercicioId && x.numero > borrada.numero ? { ...x, numero: x.numero - 1 } : x,
    )
  let actual = estado.actual
  if (actual?.serieDescansoId === id) {
    actual = { ...actual, fase: 'serie', descansoInicio: null, serieDescansoId: null }
  }
  cambiar({ ...estado, series, actual })
  encolar({ metodo: 'DELETE', ruta: `/api/series/${id}`, descripcion: `Borrar serie ${borrada.numero}` })
}

/** RN-67: bajar (o volver a subir) 10 % el peso de hoy en un ejercicio estancado. */
export function alternarDescarga(ejercicioId: string): void {
  if (!estado) return
  const actuales = estado.descargas ?? []
  cambiar({
    ...estado,
    descargas: actuales.includes(ejercicioId) ? actuales.filter((e) => e !== ejercicioId) : [...actuales, ejercicioId],
  })
}

export interface Sustituto {
  ejercicioId: string
  nombre: string
  medida: Medida
  unilateral: boolean
}

/**
 * RN-68: plan local de un sustituto: la configuración del original en el día (series, rango, peso base) con el
 * nombre y formato del sustituto. Sin sesión anterior hasta que llegue la del servidor.
 */
function planDeSustituto(original: PlanEjercicio, x: Sustituto): PlanEjercicio {
  return {
    ...original, ejercicioId: x.ejercicioId, nombre: x.nombre, medida: x.medida, unilateral: x.unilateral,
    anterior: null, sesionesSinSobrecarga: 0, anteriorDia: null,
    enLugarDeId: original.ejercicioId, enLugarDeNombre: original.nombre, original,
  }
}

/** Reemplaza una entrada del plan y, si estaba abierta, el ejercicio actual. */
function reemplazarEnPlan(s: SesionLocal, viejoId: string, nuevo: PlanEjercicio): SesionLocal {
  return {
    ...s,
    plan: s.plan.map((p) => (p.ejercicioId === viejoId ? nuevo : p)),
    actual: s.actual?.ejercicioId === viejoId ? { ...s.actual, ejercicioId: nuevo.ejercicioId } : s.actual,
    descargas: (s.descargas ?? []).filter((e) => e !== viejoId),
  }
}

/**
 * RN-68: hoy se hace otro ejercicio en lugar de `ejercicioId` (solo si todavía no tiene series). Las series
 * quedan con el sustituto y el historial del original no se toca. `nuevo` = el ejercicio no existía y el
 * servidor lo crea con ese id.
 */
export function sustituirEjercicio(ejercicioId: string, x: Sustituto, nuevo: boolean): PlanEjercicio | null {
  if (!estado) return null
  const entrada = estado.plan.find((p) => p.ejercicioId === ejercicioId)
  if (!entrada || seriesDe(estado, ejercicioId).length > 0) return null
  const original = entrada.original ?? entrada
  if (x.ejercicioId === original.ejercicioId) {
    volverAlOriginal(ejercicioId)
    return original
  }
  const plan = planDeSustituto(original, x)
  cambiar(reemplazarEnPlan(estado, ejercicioId, plan))
  encolar({
    metodo: 'PUT', ruta: `/api/sesiones/${estado.id}/sustituciones/${original.ejercicioId}`,
    cuerpo: { ejercicioId: x.ejercicioId, nombre: nuevo ? x.nombre : null, medida: x.medida, unilateral: x.unilateral },
    descripcion: `Cambiar ${original.nombre} por ${x.nombre}`,
  })
  return plan
}

/** RN-68: cuando llega del servidor, el plan del sustituto trae su sesión anterior. */
export function completarPlanSustituto(recibido: PlanEjercicio): void {
  if (!estado) return
  const entrada = estado.plan.find((p) => p.ejercicioId === recibido.ejercicioId && p.original)
  if (!entrada || entrada.original?.ejercicioId !== recibido.enLugarDeId) return
  cambiar({
    ...estado,
    plan: estado.plan.map((p) => (p === entrada ? { ...recibido, original: entrada.original } : p)),
  })
}

/** RN-68: deshace la sustitución (solo si el sustituto no tiene series). */
export function volverAlOriginal(sustitutoId: string): void {
  if (!estado) return
  const entrada = estado.plan.find((p) => p.ejercicioId === sustitutoId)
  if (!entrada?.original || seriesDe(estado, sustitutoId).length > 0) return
  const original = entrada.original
  cambiar(reemplazarEnPlan(estado, sustitutoId, original))
  encolar({
    metodo: 'DELETE', ruta: `/api/sesiones/${estado.id}/sustituciones/${original.ejercicioId}`,
    descripcion: `Volver a ${original.nombre}`,
  })
}

/** RN-34 y RN-35: termina la sesión. Devuelve la fecha que se debe resaltar en el calendario, o null. */
export function finalizarSesion(): UltimaFinalizada | null {
  if (!estado) return null
  const s = estado
  const ahora = Date.now()
  // RN-53: si al terminar la sesión hay un ejercicio en marcha (o ninguno se terminó), el entreno acaba ahora
  const fin = s.entrenoInicio ? (hayEjercicioEnCurso(s) || !s.entrenoFin ? ahora : s.entrenoFin) : null
  const iso = (ms: number | null | undefined) => (ms ? new Date(ms).toISOString() : null)
  encolar({
    metodo: 'POST', ruta: `/api/sesiones/${s.id}/finalizar`,
    cuerpo: { finalizadaEn: iso(ahora), entrenoInicio: iso(s.entrenoInicio), entrenoFin: iso(fin) },
    descripcion: `Terminar sesión ${s.diaNombre}`,
  })
  cambiar(null)
  if (s.series.length === 0) return null
  const ultima: UltimaFinalizada = {
    sesionId: s.id, fecha: s.fecha, diaRutinaId: s.diaRutinaId, diaNombre: s.diaNombre, finalizadaEn: ahora,
    entrenoSeg: s.entrenoInicio && fin ? Math.round((fin - s.entrenoInicio) / 1000) : null,
  }
  guardar('ultimaFinalizada', ultima)
  return ultima
}

export function descartarSesion(): void {
  if (!estado) return
  encolar({ metodo: 'DELETE', ruta: `/api/sesiones/${estado.id}`, descripcion: 'Descartar sesión' })
  cambiar(null)
}

export function ultimaFinalizada(): UltimaFinalizada | null {
  return leer<UltimaFinalizada | null>('ultimaFinalizada', null)
}

export function olvidarUltimaFinalizada(): void {
  guardar('ultimaFinalizada', null)
}
