import type { CSSProperties, ReactNode } from 'react'
import type { DiaCalendario } from '../api/tipos'
import { colorDia, hoyIso } from '../dominio/formato'
import { Icono } from './Icono'

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre',
  'Noviembre', 'Diciembre']
const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

/**
 * RN-10: cada fecha con sesión muestra el nombre del día de rutina; cada fecha pasada sin sesión, desde la
 * primera sesión, muestra "Descanso". RN-35: `resaltar` anima la fecha recién terminada.
 */
export function Calendario({
  anio, mes, sesiones, primeraFecha, resaltar, onMes, onTocar, diasConPeso, pie,
}: {
  anio: number
  mes: number
  sesiones: DiaCalendario[]
  primeraFecha: string | null
  resaltar: string | null
  onMes: (delta: number) => void
  onTocar: (d: DiaCalendario) => void
  /** RN-54: fechas con peso corporal registrado; se marcan con un punto. */
  diasConPeso?: Set<string>
  /** Lo que va debajo de los días, dentro de la misma tarjeta. */
  pie?: ReactNode
}) {
  const hoy = hoyIso()
  const diasMes = new Date(anio, mes + 1, 0).getDate()
  const desfase = (new Date(anio, mes, 1).getDay() + 6) % 7 // semana empieza el lunes
  const porFecha = new Map<string, DiaCalendario[]>()
  sesiones.forEach((s) => porFecha.set(s.fecha, [...(porFecha.get(s.fecha) ?? []), s]))

  const celdas = []
  for (let i = 0; i < desfase; i++) celdas.push(<div key={`v${i}`} className="cal-celda vacia" />)
  for (let d = 1; d <= diasMes; d++) {
    const fecha = `${anio}-${String(mes + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const delDia = porFecha.get(fecha) ?? []
    const esHoy = fecha === hoy
    const descanso = delDia.length === 0 && primeraFecha !== null && fecha >= primeraFecha && fecha < hoy
    const clases = ['cal-celda', esHoy && 'hoy', fecha === resaltar && 'nuevo', delDia.length > 0 && 'entreno']
      .filter(Boolean)
      .join(' ')
    const contenido = (
      <>
        <span className="cal-num">{d}</span>
        {delDia.slice(0, 2).map((s) => (
          <span key={s.sesionId} className="cal-etiqueta" style={{ background: colorDia(s.diaNombre) }}>
            {s.diaNombre}
          </span>
        ))}
        {descanso && <span className="cal-descanso">Descanso</span>}
        {diasConPeso?.has(fecha) && <i className="punto-peso" role="img" aria-label="Peso registrado" />}
      </>
    )
    celdas.push(
      delDia.length > 0 ? (
        <button key={fecha} type="button" className={clases} onClick={() => onTocar(delDia[0])}
          style={{ '--dia': colorDia(delDia[0].diaNombre) } as CSSProperties}
          aria-label={`${d}: ${delDia.map((s) => s.diaNombre).join(', ')}`}>
          {contenido}
        </button>
      ) : (
        <div key={fecha} className={clases}>
          {contenido}
        </div>
      ),
    )
  }

  return (
    <section className="calendario" aria-label="Calendario de entrenamientos">
      <div className="cal-cabecera">
        <button type="button" className="boton-icono" onClick={() => onMes(-1)} aria-label="Mes anterior">
          <Icono nombre="izq" />
        </button>
        <h2>
          {MESES[mes]} {anio}
        </h2>
        <button type="button" className="boton-icono" onClick={() => onMes(1)} aria-label="Mes siguiente">
          <Icono nombre="der" />
        </button>
      </div>
      <div className="cal-grilla">
        {DIAS.map((d) => (
          <div key={d} className="cal-dia-semana">
            {d}
          </div>
        ))}
        {celdas}
      </div>
      {pie}
    </section>
  )
}
