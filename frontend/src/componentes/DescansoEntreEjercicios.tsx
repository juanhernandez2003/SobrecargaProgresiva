import type { PlanEjercicio, SerieDto } from '../api/tipos'
import { mmss } from '../dominio/formato'
import { DESCANSO_MAXIMO_SEG } from '../estado/sesion'

/** RN-64: el descanso entre ejercicios que se registró en una sesión (el de la serie que lo lleva). */
export function transicionDe(series: SerieDto[]): number | null {
  return series.find((s) => s.transicionSeg != null)?.transicionSeg ?? null
}

/**
 * Anillo que se llena hasta el descanso de la vez pasada antes de ese ejercicio (o 3 min si no hay): así se ve de
 * un vistazo si vas igual, más rápido o más lento. Al pasarse, se pone ámbar.
 */
export function AnilloDescanso({ seg, meta, tam = 168 }: { seg: number; meta: number; tam?: number }) {
  const r = 46
  const c = 2 * Math.PI * r
  const avance = Math.min(1, seg / Math.max(1, meta))
  const pasado = seg > meta
  return (
    <svg className={`anillo ${pasado ? 'pasado' : ''}`} width={tam} height={tam} viewBox="0 0 100 100" aria-hidden>
      <circle cx="50" cy="50" r={r} className="anillo-fondo" />
      <circle cx="50" cy="50" r={r} className="anillo-avance" strokeDasharray={c} strokeDashoffset={c * (1 - avance)}
        transform="rotate(-90 50 50)" />
    </svg>
  )
}

/**
 * RN-64: tarjeta del descanso entre ejercicios en la lista de la sesión: cronómetro grande dentro del anillo, qué
 * ejercicio terminaste, cuánto descansaste la vez pasada antes del siguiente y el botón para ir a él.
 */
export function TarjetaTransicion({
  seg, tras, siguiente, onIr,
}: {
  seg: number
  tras: PlanEjercicio | undefined
  siguiente: PlanEjercicio | null
  onIr: (p: PlanEjercicio) => void
}) {
  const vezPasada = siguiente ? transicionDe(siguiente.anterior?.series ?? []) : null
  const meta = vezPasada ?? 180
  return (
    <section className="tarjeta transicion entra" aria-label="Descanso entre ejercicios">
      <p className="referencia-titulo">Descanso entre ejercicios</p>
      <div className="transicion-reloj">
        <AnilloDescanso seg={seg} meta={meta} />
        <span className="transicion-tiempo">{mmss(seg)}</span>
      </div>
      {tras && <p className="tenue">Terminaste {tras.nombre}</p>}
      {vezPasada !== null && (
        <p className="tenue pequeno">
          La vez pasada descansaste {mmss(vezPasada)} antes de {siguiente!.nombre}
          {seg > vezPasada && <span className="delta baja"> · +{mmss(seg - vezPasada)}</span>}
        </p>
      )}
      {seg > DESCANSO_MAXIMO_SEG && <p className="tenue pequeno">Más de 30 min: este descanso no se registrará.</p>}
      {siguiente ? (
        <button type="button" className="boton grande ancho" onClick={() => onIr(siguiente)}>
          Siguiente: {siguiente.nombre}
        </button>
      ) : (
        <p className="tenue pequeno">Ya no quedan ejercicios pendientes.</p>
      )}
    </section>
  )
}

/** RN-64: versión compacta en la pantalla previa del ejercicio: el reloj sigue hasta tocar "Empezar". */
export function TransicionCompacta({ seg, vezPasada }: { seg: number; vezPasada: number | null }) {
  return (
    <section className="tarjeta transicion-compacta entra" aria-label="Descanso entre ejercicios">
      <div className="transicion-reloj chico">
        <AnilloDescanso seg={seg} meta={vezPasada ?? 180} tam={64} />
      </div>
      <div>
        <p className="referencia-titulo">Descanso entre ejercicios</p>
        <p className="transicion-tiempo-chico">{mmss(seg)}</p>
        <p className="tenue pequeno">
          {vezPasada !== null ? `La vez pasada: ${mmss(vezPasada)} · ` : ''}se detiene al tocar Empezar
        </p>
      </div>
    </section>
  )
}
