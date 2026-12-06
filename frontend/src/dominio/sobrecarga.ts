// Regla de sobrecarga progresiva (RN-25 a RN-29, con dropsets RN-48 y series unilaterales RN-51).
// Copia exacta de backend/.../dominio/EvaluadorSobrecarga.java para mostrar el pop-up sin esperar a la red.
// Si cambias una, cambia la otra y sus tests (los casos son los mismos en ambos lados).
import type { Evaluacion } from '../api/tipos'

export interface SerieDato {
  peso: number
  reps: number
  /** RN-48: las bajadas suman al volumen y a las reps totales, no al peso máximo. */
  drops?: SerieDato[] | null
  /** RN-51: lado izquierdo de una serie unilateral: suma al volumen y a las reps, y cuenta para el peso máximo. */
  izquierda?: SerieDato | null
}

const EPS = 1e-9

const redondear = (v: number) => Math.round(v * 100) / 100
const lado = (x: SerieDato): SerieDato[] => (x.izquierda ? [x.izquierda] : [])
const volumen = (s: SerieDato[]): number =>
  s.reduce((t, x) => t + x.peso * x.reps + volumen(x.drops ?? []) + volumen(lado(x)), 0)
const pesoMaximo = (s: SerieDato[]) => s.reduce((m, x) => Math.max(m, x.peso, x.izquierda?.peso ?? 0), 0)
const repsTotales = (s: SerieDato[]): number =>
  s.reduce((t, x) => t + x.reps + repsTotales(x.drops ?? []) + repsTotales(lado(x)), 0)

export function evaluarSobrecarga(anterior: SerieDato[] | null | undefined, hoy: SerieDato[]): Evaluacion {
  const volHoy = redondear(volumen(hoy))
  const maxHoy = pesoMaximo(hoy)
  const repsHoy = repsTotales(hoy)

  // RN-27
  if (!anterior || anterior.length === 0) {
    return {
      resultado: 'PRIMERA_VEZ', volumenAnterior: 0, volumenHoy: volHoy, pesoMaxAnterior: 0, pesoMaxHoy: maxHoy,
      repsAnterior: 0, repsHoy, superoPeso: false, superoVolumen: false, comparaPorReps: false,
      volumenFaltante: 0, repsNecesarias: null, pesoReferencia: null, porLado: false,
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
  const ultima = hoy.length ? hoy[hoy.length - 1] : null
  const porLado = !!ultima?.izquierda

  if (!lograda) {
    if (comparaPorReps) {
      // RN-51: en unilateral, las reps que faltan se reparten entre los dos lados
      const faltan = repsAnt - repsHoy + 1
      repsNecesarias = porLado ? Math.ceil(faltan / 2) : faltan
      pesoReferencia = 0
    } else {
      volumenFaltante = redondear(volAnt - volHoy)
      // RN-51: cada rep por lado mueve el peso de los dos lados
      const peso = ultima ? ultima.peso + (ultima.izquierda?.peso ?? 0) : 0
      if (peso > EPS) {
        // RN-29: igualar no cuenta, por eso el +1
        repsNecesarias = Math.floor(volumenFaltante / peso + EPS) + 1
        pesoReferencia = ultima!.peso
      }
    }
  }

  return {
    resultado: lograda ? 'LOGRADA' : 'NO_LOGRADA',
    volumenAnterior: volAnt, volumenHoy: volHoy, pesoMaxAnterior: maxAnt, pesoMaxHoy: maxHoy,
    repsAnterior: repsAnt, repsHoy, superoPeso, superoVolumen, comparaPorReps,
    volumenFaltante, repsNecesarias, pesoReferencia, porLado,
  }
}
