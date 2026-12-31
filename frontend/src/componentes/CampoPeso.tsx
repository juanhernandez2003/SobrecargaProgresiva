import type { Unidad } from '../api/tipos'
import { aKg, desdeKg, etiquetaUnidad, leerNumero, num, numPeso, otraUnidad } from '../dominio/formato'
import { unidadPreferida } from '../dominio/preferencia'
import { Stepper } from './Stepper'

export const PESO_MAX_KG = 1000

/**
 * Estado del campo de peso. `kgExacto` guarda el peso en kg mientras el usuario no edite el número:
 * así, mover el deslizador kg/lb no introduce errores de redondeo (40 kg → 88.2 lb → 40 kg).
 */
export interface ValorPeso {
  texto: string
  unidad: Unidad
  kgExacto: number | null
  /** Unidad en que se definió `kgExacto`: en esa unidad el número se muestra exacto. */
  origen: Unidad
}

export function valorInicial(pesoKg: number, unidad: Unidad): ValorPeso {
  return { texto: numPeso(pesoKg, unidad, true), unidad, kgExacto: pesoKg, origen: unidad }
}

/**
 * RN-71: valor inicial en la unidad preferida. Si el peso se registró en la otra unidad, se convierte como lo
 * haría el deslizador: el kg exacto se conserva, así que sin tocarlo el peso es el mismo y volver a la unidad
 * original lo muestra tal cual.
 */
export function valorPreferido(pesoKg: number, registrada: Unidad = unidadPreferida(), sumado = false): ValorPeso {
  const u = unidadPreferida()
  if (sumado) return valorTotalSumado(pesoKg, u)
  return { texto: numPeso(pesoKg, u, u === registrada), unidad: u, kgExacto: pesoKg, origen: registrada }
}

/**
 * RN-69 y RN-71: un peso sumado la vez pasada (p. ej. 66 lb + 5 kg = 77.023 lb) no es exacto en ninguna unidad.
 * Se precarga como su total con un decimal (77 lb), igual que se muestra en la meta, y ese número redondeado es
 * el que se guarda si no se toca: así no aparece "77.02" ni se arrastra el decimal a las sesiones siguientes.
 */
function valorTotalSumado(pesoKg: number, u: Unidad): ValorPeso {
  const redondeado = Math.round(desdeKg(pesoKg, u) * 10) / 10
  return { texto: num(redondeado), unidad: u, kgExacto: aKg(redondeado, u), origen: u }
}

/** Campo vacío en la unidad preferida (RN-71). */
export function valorVacio(): ValorPeso {
  const u = unidadPreferida()
  return { texto: '', unidad: u, kgExacto: null, origen: u }
}

/** Peso en kg del campo, o null si no es válido (RN-18). */
export function pesoEnKg(v: ValorPeso): number | null {
  if (v.kgExacto !== null) return v.kgExacto
  const n = leerNumero(v.texto)
  if (n === null || n < 0) return null
  const pesoKg = aKg(n, v.unidad)
  return pesoKg > PESO_MAX_KG + 1e-9 ? null : pesoKg
}

/** RN-39 y RN-40: deslizador kg | lb sobre el campo, y la equivalencia en la otra unidad debajo. */
export function CampoPeso({
  valor, onCambio, etiqueta = 'Peso', pasos = { KG: 2.5, LB: 5 }, equivalencia = true,
}: {
  valor: ValorPeso
  onCambio: (v: ValorPeso) => void
  etiqueta?: string
  /** Cuánto mueven −/+ en cada unidad. Por defecto, discos de 2.5 kg o 5 lb. */
  pasos?: Record<Unidad, number>
  /** Muestra debajo el peso en la otra unidad. */
  equivalencia?: boolean
}) {
  const pesoKg = pesoEnKg(valor)

  function cambiarUnidad(nueva: Unidad) {
    if (nueva === valor.unidad) return
    const base = pesoEnKg(valor)
    if (base === null) return onCambio({ ...valor, unidad: nueva })
    // Al volver a la unidad de origen el número sale exacto; convertido, con un decimal.
    const origen = valor.kgExacto !== null ? valor.origen : valor.unidad
    onCambio({ texto: numPeso(base, nueva, nueva === origen), unidad: nueva, kgExacto: base, origen })
  }

  const deslizador = (
    <div className="deslizador" role="radiogroup" aria-label="Unidad del peso" data-unidad={valor.unidad}>
      <span className="deslizador-pulgar" aria-hidden />
      {(['KG', 'LB'] as Unidad[]).map((u) => (
        <button
          key={u}
          type="button"
          role="radio"
          aria-checked={valor.unidad === u}
          className={valor.unidad === u ? 'activa' : ''}
          onClick={() => cambiarUnidad(u)}
        >
          {etiquetaUnidad(u)}
        </button>
      ))}
    </div>
  )

  const otra = otraUnidad(valor.unidad)
  return (
    <div className="campo-peso">
      <Stepper
        etiqueta={etiqueta}
        accesorio={deslizador}
        valor={valor.texto}
        onCambio={(texto) => onCambio({ ...valor, texto, kgExacto: null })}
        paso={pasos[valor.unidad]}
        min={0}
        max={valor.unidad === 'LB' ? 2204 : PESO_MAX_KG}
        decimal
        sufijo={etiquetaUnidad(valor.unidad)}
      />
      {equivalencia && (
        <p className="equivalencia">
          {pesoKg !== null && pesoKg > 0 ? `Son ${numPeso(pesoKg, otra, false)} ${etiquetaUnidad(otra)}` : ' '}
        </p>
      )}
    </div>
  )
}
