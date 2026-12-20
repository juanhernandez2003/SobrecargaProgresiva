// Contrato JSON con el backend (ver backend/.../api/*Dtos.java).

/** RN-39: unidad en que se registró un peso. El peso viaja y se guarda siempre en kg. */
export type Unidad = 'KG' | 'LB'

/** RN-44: formato del ejercicio. En TIEMPO, `reps` (de series y rangos) guarda segundos. */
export type Medida = 'REPS' | 'TIEMPO'

/** RN-47: una bajada de un dropset. `peso` en kg. */
export interface DropDto {
  peso: number
  reps: number
  unidad?: Unidad | null
}

/** RN-50: un lado de una serie unilateral. `peso` en kg; `reps` = segundos en ejercicios por tiempo. */
export interface LadoDto {
  peso: number
  reps: number
  unidad?: Unidad | null
}

/** RN-50: en una serie unilateral, `peso`/`reps`/`unidad` son del lado derecho e `izquierda` el otro lado. */
export interface SerieDto {
  id: string
  sesionId: string
  ejercicioId: string
  numero: number
  peso: number
  reps: number
  /** Descanso DESPUÉS de esta serie, en segundos (RN-22). */
  descansoSeg: number | null
  adicional: boolean
  /** null en datos antiguos = kg */
  unidad?: Unidad | null
  /** RN-47: bajadas del dropset, en orden. Vacío o ausente en una serie normal. */
  drops?: DropDto[] | null
  izquierda?: LadoDto | null
  /** RN-64: en la primera serie de un ejercicio, el descanso desde el ejercicio anterior (segundos). */
  transicionSeg?: number | null
  /** RN-68: partes del peso en distintas unidades ("20:KG+25:LB"); `peso` es el total en kg. */
  desglose?: string | null
}

export interface DiaCiclo {
  id: string
  posicion: number
  nombre: string
}

export interface SesionActivaDto {
  id: string
  diaRutinaId: string
  fecha: string
  iniciadaEn: string
  series: SerieDto[]
  sustituciones?: SustitucionDto[] | null
}

/** RN-67: en la sesión, `ejercicioOriginalId` se hizo con `ejercicioId` en su lugar. */
export interface SustitucionDto {
  ejercicioOriginalId: string
  ejercicioId: string
  nombre: string
  medida?: Medida | null
  unilateral?: boolean | null
}

export interface InicioDto {
  dias: DiaCiclo[]
  diaSugeridoId: string | null
  sesionActiva: SesionActivaDto | null
  primeraFecha: string | null
}

export interface DiaCalendario {
  fecha: string
  sesionId: string
  diaRutinaId: string
  diaNombre: string
}

export interface AnteriorDto {
  sesionId: string
  fecha: string
  series: SerieDto[]
}

export interface PlanEjercicio {
  ejercicioId: string
  nombre: string
  orden: number
  seriesObjetivo: number
  repsMin: number
  repsMax: number
  pesoBase: number
  unidad?: Unidad | null
  medida?: Medida | null
  unilateral?: boolean | null
  anterior: AnteriorDto | null
  /** RN-66: sesiones seguidas sin sobrecarga (de la más reciente hacia atrás). */
  sesionesSinSobrecarga?: number | null
  /** RN-67: si la sesión anterior es de otro día de rutina (sustituto sin historial en este día), su nombre. */
  anteriorDia?: string | null
  /** RN-67: este ejercicio se hace hoy en lugar de otro del día. */
  enLugarDeId?: string | null
  enLugarDeNombre?: string | null
  /** RN-67 (solo en el teléfono): el plan del ejercicio original, para volver a él. */
  original?: PlanEjercicio | null
}

export interface PlanDia {
  diaRutinaId: string
  ejercicios: PlanEjercicio[]
}

export type ResultadoSobrecarga = 'PRIMERA_VEZ' | 'LOGRADA' | 'NO_LOGRADA'

export interface Evaluacion {
  resultado: ResultadoSobrecarga
  volumenAnterior: number
  volumenHoy: number
  pesoMaxAnterior: number
  pesoMaxHoy: number
  repsAnterior: number
  repsHoy: number
  superoPeso: boolean
  superoVolumen: boolean
  comparaPorReps: boolean
  volumenFaltante: number
  repsNecesarias: number | null
  pesoReferencia: number | null
  /** RN-51: la última serie es unilateral; las reps necesarias son por cada lado. */
  porLado?: boolean
}

export interface ResumenEjercicio {
  ejercicioId: string
  nombre: string
  medida?: Medida | null
  unilateral?: boolean | null
  hoy: SerieDto[]
  anterior: AnteriorDto | null
  evaluacion: Evaluacion
  /** RN-67: nombre del ejercicio del día que este reemplazó. */
  enLugarDe?: string | null
}

export interface ResumenSesion {
  id: string
  diaRutinaId: string
  diaNombre: string
  fecha: string
  iniciadaEn: string
  finalizadaEn: string | null
  /** RN-53: del "Empezar" del primer ejercicio al final del último. Null en sesiones antiguas. */
  entrenoInicio?: string | null
  entrenoFin?: string | null
  ejercicios: ResumenEjercicio[]
}

export interface EjercicioDiaDto {
  id: string
  ejercicioId: string
  nombre: string
  orden: number
  seriesObjetivo: number
  repsMin: number
  repsMax: number
  pesoBase: number
  unidad?: Unidad | null
  medida?: Medida | null
  unilateral?: boolean | null
}

export interface DiaDto {
  id: string
  posicion: number
  nombre: string
  ejercicios: EjercicioDiaDto[]
}

export interface RutinaDto {
  dias: DiaDto[]
}

export interface EjercicioCatalogo {
  id: string
  nombre: string
  medida?: Medida | null
  unilateral?: boolean | null
}

export interface EjercicioDiaRequest {
  nombre: string
  seriesObjetivo: number
  repsMin: number
  repsMax: number
  /** en kg */
  pesoBase: number
  unidad: Unidad
  medida: Medida
  unilateral: boolean
}

/** RN-54: un registro de peso corporal. `peso` en kg. */
export interface PesoCorporalDto {
  fecha: string
  peso: number
  unidad?: Unidad | null
}

/** RN-58: cada cuánto se recuerda registrar algo. */
export type Frecuencia = 'NUNCA' | 'SEMANAL' | 'QUINCENAL' | 'MENSUAL'

/** RN-56 y RN-58. Días en ISO: lunes = 1 … domingo = 7. */
export interface PerfilDto {
  alturaCm: number | null
  recordatorioPeso: Frecuencia
  diaPeso: number
  recordatorioFotos: Frecuencia
  diaFotos: number
}

/** RN-59: de qué lado es la foto; null = sin etiqueta. */
export type EtiquetaFoto = 'FRENTE' | 'PERFIL' | 'ESPALDA' | 'OTRA'

export interface FotoDto {
  id: string
  fecha: string
  etiqueta: EtiquetaFoto | null
  ancho: number
  alto: number
  bytes: number
  creadaEn: string
}

/** RN-61 */
export interface AlmacenamientoDto {
  usadoBytes: number
  limiteBytes: number
  fotosBytes: number
  fotos: number
  porcentaje: number
}
