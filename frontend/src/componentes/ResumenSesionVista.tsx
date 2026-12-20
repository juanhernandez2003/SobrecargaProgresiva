import type { ResumenSesion } from '../api/tipos'
import { duracionEntreno, mmss, resumenSeries } from '../dominio/formato'
import { transicionDe } from './DescansoEntreEjercicios'
import { Icono } from './Icono'
import { Comparacion } from './Comparacion'
import { Insignia } from './Insignia'
import { SelectorVista } from './SelectorVista'
import { useVista } from '../estado/vista'

/** RN-11: resumen de una sesión terminada, tocando su fecha en el calendario. */
export function ResumenSesionVista({ resumen }: { resumen: ResumenSesion }) {
  const vista = useVista()
  if (resumen.ejercicios.length === 0) return <p className="tenue">Sin series registradas.</p>
  // RN-53: duración del entreno (las sesiones de antes de esta función no la tienen)
  const entrenoSeg = resumen.entrenoInicio && resumen.entrenoFin
    ? (Date.parse(resumen.entrenoFin) - Date.parse(resumen.entrenoInicio)) / 1000
    : null
  // RN-64: total y promedio del descanso entre ejercicios
  const transiciones = resumen.ejercicios.map((e) => transicionDe(e.hoy)).filter((x): x is number => x !== null)
  const totalTransiciones = transiciones.reduce((t, x) => t + x, 0)
  return (
    <div className="resumen">
      <div className="fila-entre">
        <div>
          <p className="tenue">{entrenoSeg !== null ? `Entreno: ${duracionEntreno(entrenoSeg)}` : ''}</p>
          {transiciones.length > 0 && (
            <p className="tenue pequeno">
              Entre ejercicios: {mmss(totalTransiciones)} en total · {mmss(totalTransiciones / transiciones.length)} de promedio
            </p>
          )}
        </div>
        <SelectorVista />
      </div>
      {resumen.ejercicios.map((e) => (
        <article key={e.ejercicioId} className="resumen-ejercicio">
          <div className="fila-entre">
            <h3>{e.nombre}</h3>
            <Insignia resultado={e.evaluacion.resultado} />
          </div>
          {e.enLugarDe && (
            <p className="tenue pequeno en-lugar-linea"><Icono nombre="cambiar" tam={12} /> en lugar de {e.enLugarDe}</p>
          )}
          <p className="tenue">{resumenSeries(e.hoy, vista, e.medida ?? 'REPS')}</p>
          {transicionDe(e.hoy) !== null && (
            <p className="tenue pequeno">
              <Icono nombre="reloj" tam={12} /> {mmss(transicionDe(e.hoy)!)} de descanso antes de empezarlo
              {transicionDe(e.anterior?.series ?? []) !== null && ` (la vez pasada ${mmss(transicionDe(e.anterior!.series)!)})`}
            </p>
          )}
          <Comparacion anterior={e.anterior?.series ?? []} hoy={e.hoy} evaluacion={e.evaluacion} vista={vista} medida={e.medida ?? 'REPS'} />
        </article>
      ))}
    </div>
  )
}
