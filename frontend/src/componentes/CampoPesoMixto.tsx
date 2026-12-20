import type { Unidad } from '../api/tipos'
import { escribirDesglose, leerDesglose, MAX_PARTES, totalKg, type Parte } from '../dominio/desglose'
import { aKg, desdeKg, etiquetaUnidad, leerNumero, numPeso, otraUnidad } from '../dominio/formato'
import { CampoPeso, PESO_MAX_KG, valorInicial, type ValorPeso } from './CampoPeso'
import { Icono } from './Icono'

/** Valor de una parte en su unidad, o null si el campo no es válido. */
function valorParte(v: ValorPeso): number | null {
  if (v.kgExacto !== null) return desdeKg(v.kgExacto, v.unidad)
  const n = leerNumero(v.texto)
  return n === null || n < 0 ? null : n
}

/** RN-69: partes iniciales: las del desglose de la serie de referencia, o una sola con el peso. */
export function partesIniciales(pesoKg: number, unidad: Unidad, desglose?: string | null): ValorPeso[] {
  const partes = leerDesglose(desglose)
  return partes ? partes.map((p) => valorInicial(aKg(p.valor, p.unidad), p.unidad)) : [valorInicial(pesoKg, unidad)]
}

export interface PesoMixto {
  /** Total en kg (RN-39). */
  pesoKg: number
  /** Unidad de la serie: la de la primera parte. */
  unidad: Unidad
  /** "20:KG+25:LB", o null con una sola parte. */
  desglose: string | null
}

/** RN-18 y RN-69: total en kg (0–1000) y desglose, o null si alguna parte no es válida. */
export function leerPesoMixto(partes: ValorPeso[]): PesoMixto | null {
  const valores: Parte[] = []
  for (const v of partes) {
    const valor = valorParte(v)
    if (valor === null) return null
    valores.push({ valor, unidad: v.unidad })
  }
  const pesoKg = valores.length === 1 ? (partes[0].kgExacto ?? aKg(valores[0].valor, valores[0].unidad)) : totalKg(valores)
  if (pesoKg > PESO_MAX_KG + 1e-9) return null
  return { pesoKg, unidad: partes[0].unidad, desglose: escribirDesglose(valores) }
}

/**
 * RN-69: campo de peso con "+ Sumar otro peso" para armarlo con partes en distintas unidades (barra en kg y
 * discos en lb, por ejemplo). Cada parte tiene su deslizador kg | lb y debajo va el total en las dos unidades.
 */
export function CampoPesoMixto({ partes, onCambio }: { partes: ValorPeso[]; onCambio: (p: ValorPeso[]) => void }) {
  const total = leerPesoMixto(partes)
  const mixto = partes.length > 1

  function cambiar(i: number, v: ValorPeso) {
    onCambio(partes.map((p, j) => (j === i ? v : p)))
  }

  function sumar() {
    const unidad = otraUnidad(partes[partes.length - 1].unidad)
    onCambio([...partes, { texto: '', unidad, kgExacto: null, origen: unidad }])
  }

  function quitar(i: number) {
    onCambio(partes.filter((_, j) => j !== i))
  }

  return (
    <div className={`campo-peso-mixto ${mixto ? 'mixto' : ''}`}>
      {partes.map((v, i) => (
        <div key={i} className="parte-peso">
          <CampoPeso valor={v} onCambio={(nv) => cambiar(i, nv)} etiqueta={mixto ? (i === 0 ? 'Peso 1' : `+ Peso ${i + 1}`) : 'Peso'}
            equivalencia={!mixto} />
          {mixto && (
            <button type="button" className="quitar-parte" onClick={() => quitar(i)} aria-label={`Quitar peso ${i + 1}`}>
              <Icono nombre="cerrar" tam={14} />
            </button>
          )}
        </div>
      ))}
      {mixto && (
        <p className="total-mixto" aria-live="polite">
          {total
            ? <>Total <b>{numPeso(total.pesoKg, 'KG', false)} {etiquetaUnidad('KG')}</b> · <b>{numPeso(total.pesoKg, 'LB', false)} {etiquetaUnidad('LB')}</b></>
            : 'Completa cada peso'}
        </p>
      )}
      {partes.length < MAX_PARTES && (
        <button type="button" className="enlace pequeno sumar-peso" onClick={sumar}>
          + Sumar otro peso{partes.length === 1 ? ` (en ${etiquetaUnidad(otraUnidad(partes[0].unidad))})` : ''}
        </button>
      )}
    </div>
  )
}
