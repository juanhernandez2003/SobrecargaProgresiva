import { useEffect, useState } from 'react'
import { duracion, duracionEditable, leerDuracion } from '../dominio/formato'
import { anchoCampo } from './Stepper'

export const TIEMPO_MAX_SEG = 36_000 // RN-45: 10 h

/**
 * RN-45: tiempo de una serie. Se escribe en segundos ('45') o como m:ss ('1:30'), se ajusta de a 5 s, y
 * tiene un cronómetro opcional que llena el campo al detenerlo (útil para la plancha).
 */
export function CampoTiempo({
  valor, onCambio, guia, porDefecto = 30, etiqueta = 'Tiempo', meta = null,
}: {
  valor: string
  onCambio: (v: string) => void
  /** Segundos de referencia (la serie anterior): placeholder y punto de partida de −/+ con el campo vacío. */
  guia: number | null
  /** Sin guía, −/+ parten de aquí (el mínimo del rango objetivo). */
  porDefecto?: number
  etiqueta?: string
  /** RN-66: meta de hoy. Con el campo vacío, + la pone y − pone 5 s menos; también es el placeholder. */
  meta?: number | null
}) {
  const [inicio, setInicio] = useState<number | null>(null)
  const [, setTic] = useState(0)

  useEffect(() => {
    if (inicio === null) return
    const t = setInterval(() => setTic((x) => x + 1), 250)
    return () => clearInterval(t)
  }, [inicio])

  const corriendo = inicio !== null
  const transcurrido = corriendo ? Math.floor((Date.now() - inicio) / 1000) : 0

  function mover(direccion: 1 | -1) {
    const actual = leerDuracion(valor)
    // RN-17 aplicado al tiempo: con el campo vacío, + pone la guía + 5 s y − la guía − 5 s; sin guía, el mínimo objetivo
    const deseado =
      actual !== null
        ? actual + 5 * direccion
        : meta !== null
          ? direccion > 0 ? meta : meta - 5
          : guia !== null ? guia + 5 * direccion : porDefecto
    const nuevo = Math.min(TIEMPO_MAX_SEG, Math.max(1, deseado))
    onCambio(duracionEditable(nuevo))
  }

  function alternarCronometro() {
    if (corriendo) {
      onCambio(duracionEditable(Math.max(1, transcurrido)))
      setInicio(null)
    } else {
      setInicio(Date.now())
    }
  }

  return (
    <div className="stepper">
      <div className="stepper-cabecera">
        <span className="stepper-etiqueta">{etiqueta}</span>
        <button type="button" className={`boton-cronometro ${corriendo ? 'corriendo' : ''}`} onClick={alternarCronometro}>
          {corriendo ? `Detener · ${duracion(transcurrido)}` : 'Cronometrar'}
        </button>
      </div>
      <div className="stepper-fila">
        <button type="button" className="stepper-boton" aria-label={`Menos ${etiqueta}`} onClick={() => mover(-1)}>
          −
        </button>
        <label className="stepper-campo">
          <input
            value={corriendo ? duracionEditable(transcurrido) : valor}
            onChange={(e) => onCambio(e.target.value)}
            inputMode="decimal"
            enterKeyHint="done"
            placeholder={meta !== null ? duracionEditable(meta) : guia !== null ? duracionEditable(guia) : '0:30'}
            aria-label={etiqueta}
            readOnly={corriendo}
            style={{ width: `max(3ch, ${anchoCampo(corriendo ? duracionEditable(transcurrido) : valor)})` }}
            onFocus={(e) => e.target.select()}
          />
          <span className="stepper-sufijo">{/^\s*\d+\s*$/.test(valor) ? 's' : ''}</span>
        </label>
        <button type="button" className="stepper-boton" aria-label={`Más ${etiqueta}`} onClick={() => mover(1)}>
          +
        </button>
      </div>
      <p className="equivalencia">{corriendo ? 'Toca Detener al terminar la serie' : 'Escribe 45 (segundos) o 1,30 (minutos)'}</p>
    </div>
  )
}
