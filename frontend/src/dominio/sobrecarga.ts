// Regla de sobrecarga progresiva (RN-25 a RN-29, con dropsets RN-48).
// Copia exacta de backend/.../dominio/EvaluadorSobrecarga.java para mostrar el pop-up sin esperar a la red.
// Si cambias una, cambia la otra y sus tests (los casos son los mismos en ambos lados).
import type { Evaluacion } from '../api/tipos'

export interface SerieDato {
  peso: number
  reps: number
  /** RN-48: las bajadas suman al volumen y a las reps totales, no al peso máximo. */
  drops?: SerieDato[] | null
}

const EPS = 1e-9

const redondear = (v: number) => Math.round(v * 100) / 100
const volumen = (s: SerieDato[]): number => s.reduce((t, x) => t + x.peso * x.reps + volumen(x.drops ?? []), 0)
const pesoMaximo = (s: SerieDato[]) => s.reduce((m, x) => Math.max(m, x.peso), 0)
const repsTotales = (s: SerieDato[]): number => s.reduce((t, x) => t + x.reps + repsTotales(x.drops ?? []), 0)

export function evaluarSobrecarga(anterior: SerieDato[] | null | undefined, hoy: SerieDato[]): Evaluacion {
  const volHoy = redondear(volumen(hoy))
  const maxHoy = pesoMaximo(hoy)
  const repsHoy = repsTotales(hoy)

  // RN-27
  if (!anterior || anterior.length === 0) {
    return {
      resultado: 'PRIMERA_VEZ', volumenAnterior: 0, volumenHoy: volHoy, pesoMaxAnterior: 0, pesoMaxHoy: maxHoy,
      repsAnterior: 0, repsHoy, superoPeso: false, superoVolumen: false, comparaPorReps: false,
      volumenFaltante: 0, repsNecesarias: null, pesoReferencia: null,
    }
  }

  const volAnt = redondear(volumen(anterior))
  const maxAnt = pesoMaximo(anterior)
  const repsAnt = repsTotales(anterior)

  // RN-26
  const superoPeso = maxHoy > maxAnt + EPS
  const comparaPorReps = volAnt < EPS && volHoy < EPS
  const superoVolumen = comparaPorReps ? repsHoy > repsAnt : volHoy > volAnt + EPS
  const lograda = superoPeso || superoVolumen

  let volumenFaltante = 0
  let repsNecesarias: number | null = null
  let pesoReferencia: number | null = null

  if (!lograda) {
    if (comparaPorReps) {
      repsNecesarias = repsAnt - repsHoy + 1
      pesoReferencia = 0
    } else {
      volumenFaltante = redondear(volAnt - volHoy)
      const peso = hoy.length ? hoy[hoy.length - 1].peso : 0
      if (peso > EPS) {
        // RN-29: igualar no cuenta, por eso el +1
        repsNecesarias = Math.floor(volumenFaltante / peso + EPS) + 1
        pesoReferencia = peso
      }
    }
  }

  return {
    resultado: lograda ? 'LOGRADA' : 'NO_LOGRADA',
    volumenAnterior: volAnt, volumenHoy: volHoy, pesoMaxAnterior: maxAnt, pesoMaxHoy: maxHoy,
    repsAnterior: repsAnt, repsHoy, superoPeso, superoVolumen, comparaPorReps,
    volumenFaltante, repsNecesarias, pesoReferencia,
  }
}
