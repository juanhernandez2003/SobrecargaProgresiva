import type { ReactNode } from 'react'
import { leerNumero } from '../dominio/formato'

/** Ancho del campo según lo escrito (el punto y los dos puntos ocupan menos), para que la unidad quede pegada al número. */
export function anchoCampo(texto: string): string {
  const letras = [...(texto || '0')].reduce((t, c) => t + (/[.,:]/.test(c) ? 0.45 : 1), 0)
  return `${(letras + 0.2).toFixed(2)}ch`
}

/**
 * Campo numérico con botones − y +. Acepta coma o punto.
 * `alVacio` decide qué valor poner cuando se toca −/+ con el campo vacío (RN-17).
 */
export function Stepper({
  etiqueta, valor, onCambio, paso, min, max, decimal = false, sufijo, placeholder, alVacio, accesorio,
}: {
  etiqueta: string
  /** Control extra a la derecha de la etiqueta (p. ej. el deslizador kg/lb). */
  accesorio?: ReactNode
  valor: string
  onCambio: (v: string) => void
  paso: number
  min: number
  max: number
  decimal?: boolean
  sufijo?: string
  placeholder?: string
  alVacio?: (direccion: 1 | -1) => number
}) {
  const mover = (direccion: 1 | -1) => {
    const actual = leerNumero(valor)
    let nuevo: number
    if (actual === null) nuevo = alVacio ? alVacio(direccion) : direccion > 0 ? min : min
    else nuevo = actual + direccion * paso
    nuevo = Math.min(max, Math.max(min, Math.round(nuevo * 100) / 100))
    onCambio(String(nuevo))
  }
  return (
    <div className="stepper">
      <div className="stepper-cabecera">
        <span className="stepper-etiqueta">{etiqueta}</span>
        {accesorio}
      </div>
      <div className="stepper-fila">
        <button type="button" className="stepper-boton" aria-label={`Menos ${etiqueta}`} onClick={() => mover(-1)}>
          −
        </button>
        <label className={`stepper-campo ${valor.length > 5 ? 'largo' : ''}`}>
          <input
            value={valor}
            onChange={(e) => onCambio(e.target.value)}
            inputMode={decimal ? 'decimal' : 'numeric'}
            enterKeyHint="done"
            placeholder={placeholder || '0'}
            style={{ width: anchoCampo(valor || placeholder || '0') }}
            aria-label={etiqueta}
            onFocus={(e) => e.target.select()}
          />
          {sufijo && <span className="stepper-sufijo">{sufijo}</span>}
        </label>
        <button type="button" className="stepper-boton" aria-label={`Más ${etiqueta}`} onClick={() => mover(1)}>
          +
        </button>
      </div>
    </div>
  )
}
