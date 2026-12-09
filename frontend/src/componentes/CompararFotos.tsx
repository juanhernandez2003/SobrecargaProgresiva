import { useMemo, useState } from 'react'
import type { EtiquetaFoto, FotoDto } from '../api/tipos'
import { fechaMedia, lapso, textoPeso, unidadDe, unidadVisible } from '../dominio/formato'
import { diasEntre } from '../dominio/recordatorios'
import { useFotos } from '../estado/fotos'
import { usePesosCorporales } from '../estado/pesoCorporal'
import { useVista } from '../estado/vista'
import { Etiquetas } from './Etiquetas'
import { FotoImg } from './FotoImg'
import { Hoja } from './Hoja'

/**
 * RN-60: dos fechas lado a lado con la misma etiqueta (por defecto la primera y la última), con el peso de cada
 * fecha si se registró. Sirve para ver el progreso y para recordar la pose.
 */
export function CompararFotos({ abierta, onCerrar }: { abierta: boolean; onCerrar: () => void }) {
  return (
    <Hoja abierta={abierta} onCerrar={onCerrar} titulo="Comparar fotos">
      {abierta && <Contenido />}
    </Hoja>
  )
}

function Contenido() {
  const fotos = useFotos()
  const pesos = usePesosCorporales()
  const vista = useVista()
  // por defecto, la etiqueta que más se repite
  const [etiqueta, setEtiqueta] = useState<EtiquetaFoto | null | 'TODAS'>(() => {
    const cuenta = new Map<string, number>()
    fotos.forEach((f) => cuenta.set(f.etiqueta ?? '', (cuenta.get(f.etiqueta ?? '') ?? 0) + 1))
    const [mas] = [...cuenta.entries()].sort((a, b) => b[1] - a[1])
    return mas ? ((mas[0] || null) as EtiquetaFoto | null) : 'TODAS'
  })
  const filtradas = useMemo(
    () => fotos.filter((f) => etiqueta === 'TODAS' || f.etiqueta === etiqueta),
    [fotos, etiqueta],
  )
  const fechas = useMemo(() => [...new Set(filtradas.map((f) => f.fecha))].sort(), [filtradas])
  const [a, setA] = useState<string | null>(null)
  const [b, setB] = useState<string | null>(null)
  const fechaA = a && fechas.includes(a) ? a : fechas[0]
  const fechaB = b && fechas.includes(b) ? b : fechas[fechas.length - 1]

  const lado = (fecha: string | undefined, onFecha: (f: string) => void) => {
    const foto: FotoDto | undefined = filtradas.find((f) => f.fecha === fecha)
    const peso = pesos.find((p) => p.fecha === fecha)
    const u = peso ? unidadVisible(vista, unidadDe(peso)) : 'KG'
    return (
      <div className="comparar-lado">
        <select value={fecha} onChange={(e) => onFecha(e.target.value)} aria-label="Fecha">
          {fechas.map((f) => <option key={f} value={f}>{fechaMedia(f)}</option>)}
        </select>
        {foto ? <FotoImg id={foto.id} tipo="imagen" className="comparar-foto" /> : <div className="foto vacia" />}
        <p className="tenue pequeno">{peso ? textoPeso(peso.peso, u, u === unidadDe(peso)) : 'Sin peso ese día'}</p>
      </div>
    )
  }

  return (
    <div className="comparar">
      <Etiquetas valor={etiqueta} onCambio={setEtiqueta} conTodas />
      {fechas.length < 2 ? (
        <p className="tenue">Necesitas fotos de al menos dos fechas {etiqueta !== 'TODAS' ? 'con esta etiqueta ' : ''}para comparar.</p>
      ) : (
        <>
          <div className="comparar-lados">
            {lado(fechaA, setA)}
            {lado(fechaB, setB)}
          </div>
          {fechaA && fechaB && fechaA !== fechaB && (
            <p className="centrado tenue">{lapso(Math.abs(diasEntre(fechaA, fechaB)))} entre una y otra</p>
          )}
        </>
      )}
    </div>
  )
}
