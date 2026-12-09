import { useState } from 'react'
import type { PesoCorporalDto, Unidad } from '../api/tipos'
import { desdeKg, etiquetaUnidad, fechaCorta, hoyIso, num, unidadDe, unidadVisible, type Vista } from '../dominio/formato'
import { cambioPeso } from './PesoCorporal'

type Rango = '3M' | '6M' | '1A' | 'TODO'
const RANGOS: { id: Rango; texto: string; meses: number | null }[] = [
  { id: '3M', texto: '3 meses', meses: 3 },
  { id: '6M', texto: '6 meses', meses: 6 },
  { id: '1A', texto: '1 año', meses: 12 },
  { id: 'TODO', texto: 'Todo', meses: null },
]

const W = 320
const H = 170
const IZQ = 36
const DER = 12
const ARR = 12
const ABA = 24

const dia = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000

/** RN-57: tu peso en el tiempo, en la unidad de la vista (RN-41). */
export function GraficaPeso({ pesos, vista }: { pesos: PesoCorporalDto[]; vista: Vista }) {
  const [rango, setRango] = useState<Rango>('6M')
  const hoy = new Date()
  const meses = RANGOS.find((r) => r.id === rango)!.meses
  const desde = meses === null ? '' : hoyIso(new Date(hoy.getFullYear(), hoy.getMonth() - meses, hoy.getDate()))
  const puntos = [...pesos].filter((p) => p.fecha >= desde).sort((a, b) => a.fecha.localeCompare(b.fecha))
  const ultimo = pesos[0]
  const u: Unidad = ultimo ? unidadVisible(vista, unidadDe(ultimo)) : 'KG'

  const selector = (
    <div className="chips" role="radiogroup" aria-label="Periodo">
      {RANGOS.map((r) => (
        <button key={r.id} type="button" role="radio" aria-checked={rango === r.id}
          className={`chip ${rango === r.id ? 'activa' : ''}`} onClick={() => setRango(r.id)}>
          {r.texto}
        </button>
      ))}
    </div>
  )

  if (puntos.length < 2) {
    return (
      <div className="grafica">
        {selector}
        <p className="tenue">{pesos.length < 2 ? 'Registra al menos dos pesos para ver la gráfica.' : 'Pocos registros en este periodo.'}</p>
      </div>
    )
  }

  const valores = puntos.map((p) => desdeKg(p.peso, u))
  let min = Math.min(...valores)
  let max = Math.max(...valores)
  const margen = Math.max(0.5, (max - min) * 0.15)
  min -= margen
  max += margen
  const x0 = dia(puntos[0].fecha)
  const x1 = Math.max(dia(puntos[puntos.length - 1].fecha), x0 + 1)
  const x = (iso: string) => IZQ + ((dia(iso) - x0) / (x1 - x0)) * (W - IZQ - DER)
  const y = (v: number) => ARR + (1 - (v - min) / (max - min)) * (H - ARR - ABA)
  const marcas = [0, 1, 2, 3].map((i) => min + ((max - min) * i) / 3)
  const linea = puntos.map((p, i) => `${i ? 'L' : 'M'}${x(p.fecha).toFixed(1)},${y(valores[i]).toFixed(1)}`).join(' ')
  const ultimoP = puntos[puntos.length - 1]

  return (
    <div className="grafica">
      {selector}
      <svg viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={`Peso de ${num(Math.round(valores[0] * 10) / 10)} a ${num(Math.round(valores[valores.length - 1] * 10) / 10)} ${etiquetaUnidad(u)}`}>
        {marcas.map((m) => (
          <g key={m}>
            <line x1={IZQ} x2={W - DER} y1={y(m)} y2={y(m)} className="grafica-guia" />
            <text x={IZQ - 6} y={y(m) + 4} textAnchor="end" className="grafica-texto">{num(Math.round(m * 10) / 10)}</text>
          </g>
        ))}
        <path d={linea} className="grafica-linea" />
        {puntos.map((p, i) => (
          <circle key={p.fecha} cx={x(p.fecha)} cy={y(valores[i])} r={p === ultimoP ? 4.5 : 3} className={p === ultimoP ? 'grafica-ultimo' : 'grafica-punto'} />
        ))}
        <text x={IZQ} y={H - 6} className="grafica-texto">{fechaCorta(puntos[0].fecha)}</text>
        <text x={W - DER} y={H - 6} textAnchor="end" className="grafica-texto">{fechaCorta(ultimoP.fecha)}</text>
      </svg>
      <p className="tenue pequeno">
        Cambio en el periodo: <b className="texto">{cambioPeso(ultimoP.peso, puntos[0].peso, u)}</b> · mín {num(Math.round(Math.min(...valores) * 10) / 10)} · máx{' '}
        {num(Math.round(Math.max(...valores) * 10) / 10)} {etiquetaUnidad(u)}
      </p>
    </div>
  )
}
