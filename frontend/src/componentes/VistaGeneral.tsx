import { useEffect, useMemo, useState } from 'react'
import { api } from '../api/cliente'
import type { DiaCalendario } from '../api/tipos'
import { colorDia, fechaMedia, hoyIso, mesCorto, num } from '../dominio/formato'
import { guardar, leer } from '../estado/almacen'

const OPCIONES = [3, 6, 12] as const
type Meses = (typeof OPCIONES)[number]

/** Lunes de la semana de una fecha. */
function lunes(f: Date): Date {
  return new Date(f.getFullYear(), f.getMonth(), f.getDate() - ((f.getDay() + 6) % 7))
}

/**
 * RN-63: vista general de 3, 6 o 12 meses: una columna por semana y un cuadro por día, pintado con el color del
 * día de rutina que entrenaste.
 */
export function VistaGeneral({ extra, version }: { extra: DiaCalendario[]; version: unknown }) {
  const [meses, setMeses] = useState<Meses>(() => leer<Meses>('vista.meses', 3))
  const hoy = new Date()
  const fin = hoyIso(hoy)
  const inicio = lunes(new Date(hoy.getFullYear(), hoy.getMonth() - meses, hoy.getDate() + 1))
  const desde = hoyIso(inicio)
  const clave = `cache.vista.${meses}`
  const [sesiones, setSesiones] = useState<DiaCalendario[]>(() => leer<DiaCalendario[]>(clave, []))

  useEffect(() => {
    setSesiones(leer<DiaCalendario[]>(clave, []))
    api.get<DiaCalendario[]>(`/api/calendario?desde=${desde}&hasta=${fin}`)
      .then((l) => {
        guardar(clave, l)
        setSesiones(l)
      })
      .catch(() => undefined)
  }, [clave, desde, fin, version])

  const porFecha = useMemo(() => {
    const m = new Map<string, DiaCalendario>()
    ;[...sesiones, ...extra].forEach((s) => s.fecha >= desde && m.set(s.fecha, s))
    return m
  }, [sesiones, extra, desde])

  const semanas = Math.ceil((new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).getTime() - inicio.getTime()) / (7 * 86400000)) + 1
  const columnas: { fecha: string; dentro: boolean }[][] = []
  const etiquetas: (string | null)[] = []
  for (let s = 0; s < semanas; s++) {
    const col = []
    let etiqueta: string | null = null
    for (let d = 0; d < 7; d++) {
      const f = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + s * 7 + d)
      if (f.getDate() === 1 || (s === 0 && d === 0)) etiqueta = mesCorto(f.getMonth())
      const fecha = hoyIso(f)
      col.push({ fecha, dentro: fecha <= fin })
    }
    columnas.push(col)
    etiquetas.push(etiqueta)
  }

  const entrenos = [...porFecha.values()]
  const porTipo = new Map<string, number>()
  entrenos.forEach((s) => porTipo.set(s.diaNombre, (porTipo.get(s.diaNombre) ?? 0) + 1))
  const porSemana = entrenos.length / Math.max(1, semanas)

  return (
    <section className="tarjeta vista-general" aria-label="Vista general de entrenamientos">
      <div className="fila-entre">
        <h2 className="titulo-seccion">Vista general</h2>
        <div className="chips" role="radiogroup" aria-label="Periodo">
          {OPCIONES.map((m) => (
            <button key={m} type="button" role="radio" aria-checked={meses === m} className={`chip ${meses === m ? 'activa' : ''}`}
              onClick={() => {
                setMeses(m)
                guardar('vista.meses', m)
              }}>
              {m === 12 ? '1 año' : `${m} meses`}
            </button>
          ))}
        </div>
      </div>
      <div className="mapa" style={{ gridTemplateColumns: `repeat(${semanas}, minmax(0, 1fr))`, gap: semanas > 30 ? 1 : 2 }}>
        {etiquetas.map((e, i) => (
          <span key={`e${i}`} className="mapa-mes" style={{ gridColumn: i + 1, gridRow: 1 }}>{e ?? ''}</span>
        ))}
        {columnas.map((col, i) =>
          col.map((c, d) => {
            const s = porFecha.get(c.fecha)
            return (
              <span key={c.fecha} className={`mapa-dia ${c.dentro ? '' : 'futuro'} ${c.fecha === fin ? 'mapa-hoy' : ''}`}
                style={{ gridColumn: i + 1, gridRow: d + 2, background: s ? colorDia(s.diaNombre) : undefined }}
                title={`${fechaMedia(c.fecha)}${s ? ': ' + s.diaNombre : ''}`} />
            )
          }),
        )}
      </div>
      <p className="tenue pequeno">
        {entrenos.length} {entrenos.length === 1 ? 'entreno' : 'entrenos'} · {num(Math.round(porSemana * 10) / 10)} por semana
      </p>
      {porTipo.size > 0 && (
        <div className="leyenda">
          {[...porTipo.entries()].sort((a, b) => b[1] - a[1]).map(([nombre, n]) => (
            <span key={nombre}><i style={{ background: colorDia(nombre) }} />{nombre} {n}</span>
          ))}
        </div>
      )}
    </section>
  )
}
