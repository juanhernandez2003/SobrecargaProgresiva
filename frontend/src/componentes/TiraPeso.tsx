import type { PesoCorporalDto } from '../api/tipos'
import { numPeso, etiquetaUnidad, unidadDe, unidadVisible } from '../dominio/formato'
import { useVista } from '../estado/vista'
import { cambioPeso } from './PesoCorporal'

const ANCHO = 102
const ALTO = 38

/**
 * RN-54: franja "Tu peso" al pie del calendario del inicio: último peso del mes que se está viendo, una línea con los
 * registros de ese mes y el cambio entre el primero y el último. Sin registros en el mes no aparece.
 */
export function TiraPeso({
  pesos, anio, mes, onAbrir,
}: { pesos: PesoCorporalDto[]; anio: number; mes: number; onAbrir: () => void }) {
  const vista = useVista()
  const prefijo = `${anio}-${String(mes + 1).padStart(2, '0')}-`
  const delMes = pesos.filter((p) => p.fecha.startsWith(prefijo)).sort((a, b) => a.fecha.localeCompare(b.fecha))
  if (delMes.length === 0) return null

  const primero = delMes[0]
  const ultimo = delMes[delMes.length - 1]
  const u = unidadVisible(vista, unidadDe(ultimo))
  const min = Math.min(...delMes.map((p) => p.peso))
  const max = Math.max(...delMes.map((p) => p.peso))
  const dia = (p: PesoCorporalDto) => Number(p.fecha.slice(8))
  const tramo = Math.max(1, dia(ultimo) - dia(primero))
  const puntos = delMes.map((p) => ({
    fecha: p.fecha,
    x: 6 + ((dia(p) - dia(primero)) / tramo) * (ANCHO - 12),
    y: max === min ? ALTO / 2 : ALTO - 7 - ((p.peso - min) / (max - min)) * (ALTO - 14),
  }))
  const cambio = cambioPeso(ultimo.peso, primero.peso, u)

  return (
    <button type="button" className="tira-peso" onClick={onAbrir} aria-label="Ver tu peso en el Perfil">
      <span className="tira-peso-dato">
        <span className="tira-peso-titulo"><i className="punto-peso" />Tu peso</span>
        <span className="tira-peso-valor">{numPeso(ultimo.peso, u, u === unidadDe(ultimo))} {etiquetaUnidad(u)}</span>
      </span>
      {delMes.length > 1 && (
        <>
          <svg width={ANCHO} height={ALTO} viewBox={`0 0 ${ANCHO} ${ALTO}`} aria-hidden>
            <polyline points={puntos.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} />
            {puntos.map((p, i) => <circle key={p.fecha} cx={p.x} cy={p.y} r={i === puntos.length - 1 ? 4 : 2.5} />)}
          </svg>
          <span className="tira-peso-dato fin">
            <span className="tira-peso-titulo">En el mes</span>
            <span className="tira-peso-cambio">{cambio === '=' ? 'Igual' : cambio}</span>
          </span>
        </>
      )}
    </button>
  )
}
