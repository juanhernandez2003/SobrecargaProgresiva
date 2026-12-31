import type { DropDto } from '../api/tipos'
import { leerNumero, pesoBajada, textoPeso, unidadDe } from '../dominio/formato'
import { CampoPeso, pesoEnKg, valorInicial, valorPreferido, type ValorPeso } from './CampoPeso'
import { Stepper } from './Stepper'

/** RN-47: máximo de bajadas por serie. */
export const DROPS_MAX = 5
const REPS_MAX = 200

export interface DropForm {
  clave: number
  peso: ValorPeso
  reps: string
}

let siguienteClave = 1

export function dropDesde(d: DropDto): DropForm {
  return { clave: siguienteClave++, peso: valorInicial(d.peso, unidadDe(d)), reps: String(d.reps) }
}

/**
 * RN-49: el peso de una bajada nueva sale de la misma bajada de la serie n anterior; si no hay (o no es menor que
 * el peso previo), ~20 % menos que el peso previo, en su misma unidad. Las reps empiezan vacías.
 */
function nuevoDrop(previo: ValorPeso, guia: DropDto | undefined): DropForm | null {
  const previoKg = pesoEnKg(previo)
  if (previoKg === null || previoKg <= 0) return null
  const peso =
    guia && guia.peso < previoKg - 1e-6
      ? valorPreferido(guia.peso, unidadDe(guia))
      : valorInicial(pesoBajada(previoKg, previo.unidad), previo.unidad)
  return { clave: siguienteClave++, peso, reps: '' }
}

/**
 * RN-47: valida las bajadas contra el peso de la serie. Devuelve los drops listos para guardar (null si alguno no
 * es válido) y, por bajada, un mensaje cuando el peso no es menor que el anterior.
 */
export function validarDrops(drops: DropForm[], pesoSerie: ValorPeso): { listos: DropDto[] | null; errores: (string | null)[] } {
  let previo = pesoEnKg(pesoSerie)
  let previoUnidad = pesoSerie.unidad
  let todosBien = true
  const listos: DropDto[] = []
  const errores = drops.map((d) => {
    const pesoKg = pesoEnKg(d.peso)
    const reps = leerNumero(d.reps)
    let error: string | null = null
    if (pesoKg === null) error = 'Peso no válido'
    else if (previo !== null && pesoKg >= previo - 1e-6) error = `Debe ser menos de ${textoPeso(previo, previoUnidad, previoUnidad === d.peso.unidad)}`
    const repsBien = reps !== null && Number.isInteger(reps) && reps >= 1 && reps <= REPS_MAX
    if (error || !repsBien || pesoKg === null) todosBien = false
    else listos.push({ peso: pesoKg, reps: reps!, unidad: d.peso.unidad })
    previo = pesoKg
    previoUnidad = d.peso.unidad
    return error
  })
  return { listos: todosBien ? listos : null, errores }
}

/** RN-47: bajadas del dropset debajo de las reps de la serie, y el botón para añadir otra. */
export function EditorDrops({
  drops, onCambio, pesoSerie, guias = [],
}: {
  drops: DropForm[]
  onCambio: (d: DropForm[]) => void
  pesoSerie: ValorPeso
  /** Bajadas de la serie n de la sesión anterior (RN-49). */
  guias?: DropDto[]
}) {
  const { errores } = validarDrops(drops, pesoSerie)
  const ultimoPeso = drops.length > 0 ? drops[drops.length - 1].peso : pesoSerie
  const ultimoKg = pesoEnKg(ultimoPeso)
  const puedeAgregar = drops.length < DROPS_MAX && ultimoKg !== null && ultimoKg > 0

  function cambiar(i: number, d: Partial<DropForm>) {
    onCambio(drops.map((x, j) => (j === i ? { ...x, ...d } : x)))
  }

  function agregar() {
    const nuevo = nuevoDrop(ultimoPeso, guias[drops.length])
    if (nuevo) onCambio([...drops, nuevo])
  }

  return (
    <>
      {drops.map((d, i) => {
        const guia = guias[i]
        return (
          <div key={d.clave} className="dropset entra">
            <div className="dropset-cabecera">
              <span className="dropset-titulo">Dropset{drops.length > 1 ? ` ${i + 1}` : ''}</span>
              <button type="button" className="dropset-quitar" onClick={() => onCambio(drops.filter((_, j) => j !== i))}>
                Quitar
              </button>
            </div>
            <CampoPeso valor={d.peso} onCambio={(peso) => cambiar(i, { peso })} />
            {errores[i] && <p className="error-campo">{errores[i]}</p>}
            <Stepper
              etiqueta="Reps"
              valor={d.reps}
              onCambio={(reps) => cambiar(i, { reps })}
              paso={1}
              min={1}
              max={REPS_MAX}
              placeholder={guia ? String(guia.reps) : ''}
              alVacio={(dir) => (guia ? Math.max(1, guia.reps + dir) : 1)}
            />
          </div>
        )
      })}
      {puedeAgregar && (
        <button type="button" className="boton secundario boton-drop" onClick={agregar}>
          + Añadir dropset
        </button>
      )}
    </>
  )
}
