import { useEffect, useState } from 'react'

const EVENTO = 'sp:aviso'

/** Muestra un mensaje corto abajo de la pantalla. */
export function avisar(mensaje: string): void {
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: mensaje }))
}

export function Avisos() {
  const [mensaje, setMensaje] = useState<string | null>(null)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const oir = (e: Event) => {
      setMensaje((e as CustomEvent<string>).detail)
      clearTimeout(t)
      t = setTimeout(() => setMensaje(null), 3500)
    }
    window.addEventListener(EVENTO, oir)
    return () => {
      window.removeEventListener(EVENTO, oir)
      clearTimeout(t)
    }
  }, [])
  return mensaje ? (
    <div className="aviso" role="status">
      {mensaje}
    </div>
  ) : null
}
