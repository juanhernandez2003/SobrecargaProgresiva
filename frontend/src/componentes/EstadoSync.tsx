import { useSyncExternalStore } from 'react'
import { pendientes, suscribirCola } from '../estado/cola'
import { Icono } from './Icono'

/** RN-36: indicador de cambios por sincronizar. */
export function EstadoSync() {
  const n = useSyncExternalStore(suscribirCola, pendientes)
  if (n === 0) return null
  return (
    <span className="chip-sync" title="Se enviarán cuando haya conexión">
      <Icono nombre="nube" tam={14} /> {n} {n === 1 ? 'cambio' : 'cambios'} sin sincronizar
    </span>
  )
}
