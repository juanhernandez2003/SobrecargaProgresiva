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
  anterior: AnteriorDto | null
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
}

export interface ResumenEjercicio {
  ejercicioId: string
  nombre: string
  medida?: Medida | null
  hoy: SerieDto[]
  anterior: AnteriorDto | null
  evaluacion: Evaluacion
}

export interface ResumenSesion {
  id: string
  diaRutinaId: string
  diaNombre: string
  fecha: string
  iniciadaEn: string
  finalizadaEn: string | null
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
}
