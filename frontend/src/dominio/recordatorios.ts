// RN-58: cuándo toca recordar el peso corporal o las fotos de progreso.
import type { Frecuencia } from '../api/tipos'
import { hoyIso } from './formato'

export const DIAS_FRECUENCIA: Record<Frecuencia, number> = { NUNCA: 0, SEMANAL: 7, QUINCENAL: 14, MENSUAL: 28 }

export const NOMBRE_FRECUENCIA: Record<Frecuencia, string> = {
  NUNCA: 'Nunca', SEMANAL: 'Cada semana', QUINCENAL: 'Cada 2 semanas', MENSUAL: 'Cada mes',
}

/** ISO: lunes = 1 … domingo = 7. */
export const NOMBRE_DIA = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

export const diaIso = (fecha: Date) => ((fecha.getDay() + 6) % 7) + 1

/** Días enteros entre dos fechas 'AAAA-MM-DD'. */
export function diasEntre(desde: string, hasta: string): number {
  const a = Date.UTC(+desde.slice(0, 4), +desde.slice(5, 7) - 1, +desde.slice(8, 10))
  const b = Date.UTC(+hasta.slice(0, 4), +hasta.slice(5, 7) - 1, +hasta.slice(8, 10))
  return Math.round((b - a) / 86400000)
}

/** La próxima fecha, después de hoy, que cae en el día elegido. */
export function proximoDia(dia: number, hoy = new Date()): string {
  const falta = ((dia - diaIso(hoy) + 6) % 7) + 1
  return hoyIso(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + falta))
}

/**
 * RN-58. El día elegido, toca si el último registro tiene al menos (periodo − 2) días (así un registro hecho un
 * par de días antes cuenta para ese ciclo). Cualquier otro día, solo si ya se pasó del periodo (se perdió el día
 * elegido). Sin ningún registro, toca el día elegido. "Ahora no" lo pospone hasta el siguiente día elegido.
 */
export function tocaRecordatorio({
  frecuencia, dia, ultimaFecha, pospuestoHasta, hoy = new Date(),
}: {
  frecuencia: Frecuencia
  dia: number
  ultimaFecha: string | null
  pospuestoHasta?: string | null
  hoy?: Date
}): boolean {
  const periodo = DIAS_FRECUENCIA[frecuencia]
  if (periodo === 0) return false
  const fechaHoy = hoyIso(hoy)
  if (pospuestoHasta && fechaHoy < pospuestoHasta) return false
  const esElDia = diaIso(hoy) === dia
  if (!ultimaFecha) return esElDia
  const dias = diasEntre(ultimaFecha, fechaHoy)
  if (dias <= 0) return false
  return esElDia ? dias >= periodo - 2 : dias >= periodo + 1
}
