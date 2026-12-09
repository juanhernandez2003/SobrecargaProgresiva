// RN-56 y RN-58: altura y recordatorios. Se guardan en el teléfono y se envían con la cola (RN-36).
import { api } from '../api/cliente'
import type { PerfilDto } from '../api/tipos'
import { pendientes, encolar } from './cola'
import { crearTienda } from './tienda'

export const PERFIL_POR_DEFECTO: PerfilDto = {
  alturaCm: null, recordatorioPeso: 'SEMANAL', diaPeso: 7, recordatorioFotos: 'SEMANAL', diaFotos: 7,
}

const tienda = crearTienda<PerfilDto>('perfil', PERFIL_POR_DEFECTO)

export const usePerfil = tienda.usar
export const perfilActual = tienda.obtener

export async function cargarPerfil(): Promise<PerfilDto> {
  const p = await api.get<PerfilDto>('/api/perfil')
  // si hay cambios sin enviar, el del teléfono es el más nuevo
  if (pendientes() === 0) tienda.poner(p)
  return tienda.obtener()
}

export function guardarPerfil(cambios: Partial<PerfilDto>): void {
  const nuevo = { ...tienda.obtener(), ...cambios }
  tienda.poner(nuevo)
  encolar({ metodo: 'PUT', ruta: '/api/perfil', cuerpo: nuevo, descripcion: 'Perfil' })
}
