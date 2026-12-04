import { useEffect, type ReactNode } from 'react'

/** Hoja inferior (bottom sheet) o diálogo centrado, con fondo que cierra al tocarlo. */
export function Hoja({
  abierta, onCerrar, titulo, children, centrada = false, cerrable = true,
}: {
  abierta: boolean
  onCerrar: () => void
  titulo?: string
  children: ReactNode
  centrada?: boolean
  cerrable?: boolean
}) {
  useEffect(() => {
    if (!abierta) return
    const alTeclear = (e: KeyboardEvent) => e.key === 'Escape' && cerrable && onCerrar()
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [abierta, cerrable, onCerrar])

  if (!abierta) return null
  return (
    <div className={`capa ${centrada ? 'capa-centro' : ''}`} onClick={() => cerrable && onCerrar()}>
      <div
        className={centrada ? 'dialogo' : 'hoja'}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        onClick={(e) => e.stopPropagation()}
      >
        {!centrada && <div className="hoja-asa" aria-hidden />}
        {titulo && <h2 className="hoja-titulo">{titulo}</h2>}
        {children}
      </div>
    </div>
  )
}
