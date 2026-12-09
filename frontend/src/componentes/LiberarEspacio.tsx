import { useMemo, useState } from 'react'
import type { FotoDto } from '../api/tipos'
import { mesAnio, num, tamano } from '../dominio/formato'
import { borrarFotos, guardarEnTelefono, UMBRAL_AVISO, useAlmacenamiento, useFotos } from '../estado/fotos'
import { avisar } from './Aviso'
import { Hoja } from './Hoja'
import { Icono } from './Icono'

/** RN-61: barra de uso del almacenamiento contra el límite del plan gratis. */
export function BarraAlmacenamiento() {
  const a = useAlmacenamiento()
  if (!a) return <p className="tenue">Uso del almacenamiento: sin datos (sin conexión).</p>
  const lleno = a.porcentaje >= UMBRAL_AVISO
  return (
    <div className="almacenamiento">
      <div className={`barra-uso ${lleno ? 'llena' : ''}`} role="progressbar" aria-valuenow={a.porcentaje} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${Math.min(100, a.porcentaje)}%` }} />
      </div>
      <p className="tenue pequeno">
        {tamano(a.usadoBytes)} de {tamano(a.limiteBytes)} ({num(a.porcentaje)} %) · {a.fotos} {a.fotos === 1 ? 'foto' : 'fotos'} ({tamano(a.fotosBytes)})
      </p>
    </div>
  )
}

/**
 * RN-62: liberar espacio. Las fotos se agrupan por mes; eliges cuáles, las guardas en el teléfono (para no
 * perderlas) y las borras de la base. La decisión es tuya: lo normal es conservar las primeras y las últimas.
 */
export function LiberarEspacio({ abierta, onCerrar }: { abierta: boolean; onCerrar: () => void }) {
  return (
    <Hoja abierta={abierta} onCerrar={onCerrar} titulo="Liberar espacio">
      {abierta && <Contenido onCerrar={onCerrar} />}
    </Hoja>
  )
}

function Contenido({ onCerrar }: { onCerrar: () => void }) {
  const fotos = useFotos()
  const [elegidos, setElegidos] = useState<Set<string>>(new Set())
  const [guardadas, setGuardadas] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [ocupado, setOcupado] = useState(false)

  const meses = useMemo(() => {
    const m = new Map<string, FotoDto[]>()
    fotos.forEach((f) => m.set(f.fecha.slice(0, 7), [...(m.get(f.fecha.slice(0, 7)) ?? []), f]))
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [fotos])

  const seleccion = fotos.filter((f) => elegidos.has(f.fecha.slice(0, 7)))
  const bytes = seleccion.reduce((t, f) => t + f.bytes, 0)

  function alternar(mes: string) {
    setElegidos((s) => {
      const n = new Set(s)
      if (n.has(mes)) n.delete(mes)
      else n.add(mes)
      return n
    })
    setGuardadas(false)
    setConfirmando(false)
  }

  return (
    <div className="formulario-serie">
      <BarraAlmacenamiento />
      <p className="tenue">
        Elige los meses de fotos que quieres quitar. Primero guárdalas en tu teléfono para no perderlas; luego bórralas
        de la app. Normalmente vale la pena conservar las primeras y las más recientes.
      </p>
      {meses.length === 0 && <p className="tenue">No hay fotos guardadas.</p>}
      <ul className="lista-meses">
        {meses.map(([mes, lista], i) => (
          <li key={mes}>
            <label className="mes-fila">
              <input type="checkbox" checked={elegidos.has(mes)} onChange={() => alternar(mes)} />
              <span className="mes-nombre">
                {mesAnio(mes)}
                {i === 0 && meses.length > 1 && <span className="tenue pequeno"> · las primeras</span>}
                {i === meses.length - 1 && meses.length > 1 && <span className="tenue pequeno"> · las más recientes</span>}
              </span>
              <span className="tenue pequeno">{lista.length} · {tamano(lista.reduce((t, f) => t + f.bytes, 0))}</span>
            </label>
          </li>
        ))}
      </ul>
      {seleccion.length > 0 && (
        <>
          <button type="button" className="boton secundario ancho" disabled={ocupado} onClick={async () => {
            setOcupado(true)
            try {
              const r = await guardarEnTelefono(seleccion)
              if (r !== 'cancelado') setGuardadas(true)
            } catch (e) {
              avisar(e instanceof Error ? e.message : 'No se pudieron guardar')
            } finally {
              setOcupado(false)
            }
          }}>
            <Icono nombre="compartir" tam={18} /> Guardar {seleccion.length} {seleccion.length === 1 ? 'foto' : 'fotos'} en el teléfono
          </button>
          {confirmando ? (
            <button type="button" className="boton peligro ancho" disabled={ocupado} onClick={async () => {
              setOcupado(true)
              try {
                const n = await borrarFotos(seleccion.map((f) => f.id))
                avisar(`${n} ${n === 1 ? 'foto borrada' : 'fotos borradas'} · ${tamano(bytes)} liberados`)
                onCerrar()
              } catch (e) {
                avisar(e instanceof Error ? e.message : 'No se pudieron borrar')
                setOcupado(false)
              }
            }}>
              {guardadas ? 'Confirmar: borrar' : 'No las guardaste. ¿Borrar igual?'} {seleccion.length} {seleccion.length === 1 ? 'foto' : 'fotos'}
            </button>
          ) : (
            <button type="button" className="boton secundario ancho peligro-texto" onClick={() => setConfirmando(true)}>
              Borrar {seleccion.length} {seleccion.length === 1 ? 'foto' : 'fotos'} de la app ({tamano(bytes)})
            </button>
          )}
        </>
      )}
    </div>
  )
}
