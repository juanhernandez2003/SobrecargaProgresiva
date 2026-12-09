// RN-54: peso corporal. Como la sesión (RN-36), se guarda primero en el teléfono y se envía con la cola.
import { api } from '../api/cliente'
import type { PesoCorporalDto, Unidad } from '../api/tipos'
import { encolar, pendientes } from './cola'
import { crearTienda } from './tienda'

/** RN-54: entre 20 y 400 kg. */
export const PESO_CORPORAL_MIN_KG = 20
export const PESO_CORPORAL_MAX_KG = 400

const tienda = crearTienda<PesoCorporalDto[]>('pesosCorporales', [])

const ordenar = (l: PesoCorporalDto[]) => [...l].sort((a, b) => b.fecha.localeCompare(a.fecha))

/** Más reciente primero. */
export const usePesosCorporales = tienda.usar
export const pesosActuales = tienda.obtener

/** Trae el historial del servidor; si hay cambios sin enviar, se queda con lo del teléfono. */
export async function cargarPesosCorporales(): Promise<void> {
  const lista = await api.get<PesoCorporalDto[]>('/api/peso-corporal')
  if (pendientes() === 0) tienda.poner(ordenar(lista))
}

export function guardarPesoCorporal(fecha: string, pesoKg: number, unidad: Unidad): void {
  tienda.poner(ordenar([...tienda.obtener().filter((p) => p.fecha !== fecha), { fecha, peso: pesoKg, unidad }]))
  encolar({
    metodo: 'PUT', ruta: `/api/peso-corporal/${fecha}`, cuerpo: { peso: pesoKg, unidad },
    descripcion: `Peso corporal del ${fecha}`,
  })
}

export function borrarPesoCorporal(fecha: string): void {
  tienda.poner(tienda.obtener().filter((p) => p.fecha !== fecha))
  encolar({ metodo: 'DELETE', ruta: `/api/peso-corporal/${fecha}`, descripcion: `Borrar peso del ${fecha}` })
}
