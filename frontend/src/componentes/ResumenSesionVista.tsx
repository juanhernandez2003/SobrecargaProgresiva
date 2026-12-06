import type { ResumenSesion } from '../api/tipos'
import { duracionEntreno, resumenSeries } from '../dominio/formato'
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
  return (
    <div className="resumen">
      <div className="fila-entre">
        <p className="tenue">{entrenoSeg !== null ? `Entreno: ${duracionEntreno(entrenoSeg)}` : ''}</p>
        <SelectorVista />
      </div>
      {resumen.ejercicios.map((e) => (
        <article key={e.ejercicioId} className="resumen-ejercicio">
          <div className="fila-entre">
            <h3>{e.nombre}</h3>
            <Insignia resultado={e.evaluacion.resultado} />
          </div>
          <p className="tenue">{resumenSeries(e.hoy, vista, e.medida ?? 'REPS')}</p>
          <Comparacion anterior={e.anterior?.series ?? []} hoy={e.hoy} evaluacion={e.evaluacion} vista={vista} medida={e.medida ?? 'REPS'} />
        </article>
      ))}
    </div>
  )
}
