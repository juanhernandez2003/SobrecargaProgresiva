// RN-69: pantalla siempre encendida mientras haya una sesión en curso (si el teléfono lo permite).
import { useEffect, useSyncExternalStore } from 'react'
import { guardar, leer } from './almacen'

let activado: boolean = leer<boolean>('mantenerPantalla', true)
const oyentes = new Set<() => void>()

export function cambiarMantenerPantalla(v: boolean): void {
  activado = v
  guardar('mantenerPantalla', v)
  oyentes.forEach((f) => f())
}

export function useMantenerPantallaActivado(): boolean {
  return useSyncExternalStore(
    (f) => {
      oyentes.add(f)
      return () => oyentes.delete(f)
    },
    () => activado,
  )
}

/** Si el navegador tiene Screen Wake Lock (Safari 16.4+; en apps de pantalla de inicio, iOS 18.4+). */
export const wakeLockDisponible = () => typeof navigator !== 'undefined' && 'wakeLock' in navigator

type Candado = { release: () => Promise<void>; released?: boolean }

/**
 * Pide que la pantalla no se apague mientras `activo`. iOS suelta el candado al salir de la app o bloquear el
 * teléfono, así que se vuelve a pedir cada vez que la app vuelve a estar visible.
 */
export function useMantenerPantalla(activo: boolean): void {
  const preferido = useMantenerPantallaActivado()
  const pedirlo = activo && preferido
  useEffect(() => {
    if (!pedirlo) return
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Candado> } }
    if (!nav.wakeLock) return
    let candado: Candado | null = null
    let vivo = true
    const pedir = () => {
      if (document.visibilityState !== 'visible' || (candado && !candado.released)) return
      nav.wakeLock!.request('screen').then((c) => {
        if (vivo) candado = c
        else void c.release().catch(() => undefined)
      }).catch(() => undefined)
    }
    pedir()
    document.addEventListener('visibilitychange', pedir)
    // iOS a veces niega el candado al volver de la pantalla de inicio; con un toque se vuelve a pedir
    document.addEventListener('pointerdown', pedir, { passive: true })
    return () => {
      vivo = false
      document.removeEventListener('visibilitychange', pedir)
      document.removeEventListener('pointerdown', pedir)
      void candado?.release().catch(() => undefined)
    }
  }, [pedirlo])
}
