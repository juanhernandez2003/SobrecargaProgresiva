import type { Evaluacion, Medida, SerieDto, Unidad } from '../api/tipos'
import {
  desdeKg, duracion, etiquetaUnidad, num, numPeso, textoSerie, unidadDe, unidadVisible, type Vista,
} from '../dominio/formato'

function delta(valor: number, unidad: string) {
  if (Math.abs(valor) < 0.05) return <span className="delta igual">=</span>
  const signo = valor > 0 ? '+' : '−'
  return (
    <span className={`delta ${valor > 0 ? 'sube' : 'baja'}`}>
      {signo}
      {num(Math.round(Math.abs(valor) * 10) / 10)}
      {unidad}
    </span>
  )
}

const repsDrop = (s: SerieDto) => (s.drops ?? []).reduce((t, d) => t + d.reps, 0)
// RN-51: en una serie unilateral se comparan el peso mayor y las reps de los dos lados juntos
const pesoSerie = (s: SerieDto) => Math.max(s.peso, s.izquierda?.peso ?? 0)
const repsSerie = (s: SerieDto) => s.reps + (s.izquierda?.reps ?? 0)

/** Unidad de los totales: la de la vista, o la de la última serie de hoy si se ve "como se registró". */
export function unidadTotales(hoy: SerieDto[], anterior: SerieDto[], vista: Vista): Unidad {
  const ref = hoy[hoy.length - 1] ?? anterior[anterior.length - 1]
  return unidadVisible(vista, ref ? unidadDe(ref) : 'KG')
}

/** RN-32: comparación serie a serie y totales, en la unidad de la vista (RN-41); por tiempo en segundos (RN-46). */
export function Comparacion({
  anterior, hoy, evaluacion, vista, medida = 'REPS',
}: {
  anterior: SerieDto[]
  hoy: SerieDto[]
  evaluacion: Evaluacion
  vista: Vista
  medida?: Medida
}) {
  const tiempo = medida === 'TIEMPO'
  const filas = Math.max(anterior.length, hoy.length)
  const ut = unidadTotales(hoy, anterior, vista)
  return (
    <div className="comparacion">
      <table>
        <thead>
          <tr>
            <th>Serie</th>
            <th>Anterior</th>
            <th>Hoy</th>
            <th>Cambio</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: filas }, (_, i) => {
            const a = anterior[i]
            const h = hoy[i]
            const u = h ?? a ? unidadVisible(vista, unidadDe((h ?? a)!)) : 'KG'
            return (
              <tr key={i}>
                <td>S{i + 1}</td>
                <td>{a ? textoSerie(a, vista, medida) : '–'}</td>
                <td>{h ? textoSerie(h, vista, medida) : '–'}</td>
                <td>
                  {a && h ? (
                    <>
                      {Math.abs(pesoSerie(h) - pesoSerie(a)) > 1e-6 && delta(desdeKg(pesoSerie(h) - pesoSerie(a), u), ` ${etiquetaUnidad(u)}`)}{' '}
                      {delta(repsSerie(h) - repsSerie(a), tiempo ? ' s' : '')}
                      {/* RN-48: cambio en las reps del dropset, si alguna de las dos lo tuvo */}
                      {(repsDrop(a) > 0 || repsDrop(h) > 0) && <> {delta(repsDrop(h) - repsDrop(a), ' drop')}</>}
                    </>
                  ) : (
                    '–'
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="comparacion-totales">
        {evaluacion.comparaPorReps ? (
          <span>
            {tiempo ? 'Tiempo total' : 'Reps totales'}: {tiempo ? duracion(evaluacion.repsAnterior) : evaluacion.repsAnterior} →{' '}
            <b>{tiempo ? duracion(evaluacion.repsHoy) : evaluacion.repsHoy}</b>
          </span>
        ) : (
          <span>
            Volumen: {numPeso(evaluacion.volumenAnterior, ut, false)} → <b>{numPeso(evaluacion.volumenHoy, ut, false)} {etiquetaUnidad(ut)}{tiempo ? '·s' : ''}</b>
          </span>
        )}
        {(evaluacion.pesoMaxAnterior > 0 || evaluacion.pesoMaxHoy > 0) && (
          <span>
            Peso máx.: {numPeso(evaluacion.pesoMaxAnterior, ut, false)} → <b>{numPeso(evaluacion.pesoMaxHoy, ut, false)} {etiquetaUnidad(ut)}</b>
          </span>
        )}
      </div>
    </div>
  )
}
