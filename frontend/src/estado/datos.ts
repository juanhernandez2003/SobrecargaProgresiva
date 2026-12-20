// RN-37: lecturas con caché en el teléfono. Se muestra lo guardado al instante y se refresca con la red.
import { api } from '../api/cliente'
import type { DiaCalendario, EjercicioCatalogo, InicioDto, PlanDia, PlanEjercicio, RutinaDto } from '../api/tipos'
import { guardar, leer } from './almacen'

export const inicioCacheado = () => leer<InicioDto | null>('cache.inicio', null)
export const planesCacheados = () => leer<PlanDia[] | null>('cache.planes', null)
export const rutinaCacheada = () => leer<RutinaDto | null>('cache.rutina', null)

const claveMes = (anio: number, mes: number) => `cache.cal.${anio}-${String(mes + 1).padStart(2, '0')}`
export const calendarioCacheado = (anio: number, mes: number) => leer<DiaCalendario[] | null>(claveMes(anio, mes), null)

export async function cargarInicio(): Promise<InicioDto> {
  const datos = await api.get<InicioDto>('/api/inicio', 20000)
  guardar('cache.inicio', datos)
  return datos
}

export async function cargarPlanes(timeoutMs = 20000): Promise<PlanDia[]> {
  const datos = await api.get<PlanDia[]>('/api/planes', timeoutMs)
  guardar('cache.planes', datos)
  return datos
}

/** Planes frescos si la red responde rápido; si no, los guardados. */
export async function planesParaEmpezar(): Promise<PlanDia[] | null> {
  try {
    return await cargarPlanes(6000)
  } catch {
    return planesCacheados()
  }
}

export async function cargarCalendario(anio: number, mes: number): Promise<DiaCalendario[]> {
  const desde = new Date(anio, mes, 1)
  const hasta = new Date(anio, mes + 1, 0)
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const datos = await api.get<DiaCalendario[]>(`/api/calendario?desde=${iso(desde)}&hasta=${iso(hasta)}`, 20000)
  guardar(claveMes(anio, mes), datos)
  return datos
}

export function guardarRutina(r: RutinaDto): RutinaDto {
  guardar('cache.rutina', r)
  return r
}

/** RN-68: catálogo de ejercicios (para elegir un sustituto). Se guarda para poder elegir sin red. */
export const catalogoCacheado = () => leer<EjercicioCatalogo[] | null>('cache.catalogo', null)

export async function cargarCatalogo(): Promise<EjercicioCatalogo[]> {
  const datos = await api.get<EjercicioCatalogo[]>('/api/ejercicios', 8000)
  guardar('cache.catalogo', datos)
  return datos
}

/** RN-68: plan de un sustituto con su sesión anterior (en el día o, si nunca se hizo ahí, en otro). */
export function cargarPlanSustituto(diaId: string, originalId: string, ejercicioId: string): Promise<PlanEjercicio> {
  const q = new URLSearchParams({ dia: diaId, original: originalId, ejercicio: ejercicioId })
  return api.get<PlanEjercicio>(`/api/planes/sustituto?${q}`, 8000)
}
