import { useEffect, useRef, useState } from 'react'
import type { EtiquetaFoto, FotoDto } from '../api/tipos'
import { hoyIso } from '../dominio/formato'
import { cargarAlmacenamiento, comprimirFoto, NOMBRE_ETIQUETA, subirFoto, useFotos } from '../estado/fotos'
import { avisar } from './Aviso'
import { Etiquetas } from './Etiquetas'
import { FotoImg } from './FotoImg'
import { Hoja } from './Hoja'
import { Icono } from './Icono'

interface Pendiente {
  clave: number
  archivo: File
  vista: string
  etiqueta: EtiquetaFoto | null
}

let siguiente = 1
const ORDEN: EtiquetaFoto[] = ['FRENTE', 'PERFIL', 'ESPALDA']

/** RN-60: la última foto de cada etiqueta, para acordarse de cómo posar. */
export function ultimasPorEtiqueta(fotos: FotoDto[]): FotoDto[] {
  const vistas = new Set<string>()
  const res: FotoDto[] = []
  for (const f of fotos) {
    const e = f.etiqueta ?? 'SIN'
    if (!vistas.has(e)) {
      vistas.add(e)
      res.push(f)
    }
  }
  return res.slice(0, 4)
}

/** Fotos para guiarse con la pose, con su etiqueta debajo. */
export function GuiaPose({ fotos }: { fotos: FotoDto[] }) {
  const guia = ultimasPorEtiqueta(fotos)
  if (guia.length === 0) return null
  return (
    <div className="guia-pose">
      <p className="tenue pequeno">Tus últimas fotos, para repetir la pose:</p>
      <div className="fotos-fila">
        {guia.map((f) => (
          <figure key={f.id}>
            <FotoImg id={f.id} />
            <figcaption>{f.etiqueta ? NOMBRE_ETIQUETA[f.etiqueta] : 'Sin etiqueta'}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

/**
 * RN-59: tomar o elegir una o varias fotos (el iPhone ofrece cámara, fototeca o archivos), ponerles etiqueta y
 * fecha, comprimirlas y subirlas.
 */
export function AgregarFotos({
  abierta, onCerrar, fechaInicial,
}: {
  abierta: boolean
  onCerrar: () => void
  fechaInicial?: string
}) {
  const fotos = useFotos()
  const entrada = useRef<HTMLInputElement>(null)
  const [pendientes, setPendientes] = useState<Pendiente[]>([])
  const [fecha, setFecha] = useState(fechaInicial ?? hoyIso())
  const [subiendo, setSubiendo] = useState<{ hecho: number; total: number } | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (abierta) {
      setFecha(fechaInicial ?? hoyIso())
      setError(null)
    }
  }, [abierta, fechaInicial])

  function limpiar() {
    pendientes.forEach((p) => URL.revokeObjectURL(p.vista))
    setPendientes([])
    setSubiendo(null)
    setError(null)
  }

  function cerrar() {
    if (subiendo) return
    limpiar()
    onCerrar()
  }

  function elegidas(lista: FileList | null) {
    // se copian ya: la lista del input se vacía cuando se limpia el campo
    const archivos = Array.from(lista ?? [])
    if (archivos.length === 0) return
    setPendientes((prev) => {
      const nuevas = archivos.map((archivo, i) => ({
        clave: siguiente++,
        archivo,
        vista: URL.createObjectURL(archivo),
        // sugiere frente, perfil, espalda en orden; se puede cambiar
        etiqueta: ORDEN[prev.length + i] ?? null,
      }))
      return [...prev, ...nuevas]
    })
    setError(null)
  }

  async function guardar() {
    setError(null)
    setSubiendo({ hecho: 0, total: pendientes.length })
    let restantes = [...pendientes]
    try {
      for (const p of pendientes) {
        const c = await comprimirFoto(p.archivo)
        await subirFoto(c, fecha, p.etiqueta)
        URL.revokeObjectURL(p.vista)
        restantes = restantes.filter((x) => x.clave !== p.clave)
        setPendientes(restantes)
        setSubiendo((s) => (s ? { ...s, hecho: s.hecho + 1 } : s))
      }
      avisar(pendientes.length === 1 ? 'Foto guardada' : `${pendientes.length} fotos guardadas`)
      void cargarAlmacenamiento().catch(() => undefined)
      setSubiendo(null)
      onCerrar()
    } catch (e) {
      setSubiendo(null)
      setError(`${e instanceof Error ? e.message : 'No se pudo subir'}. Las fotos que faltan siguen aquí: intenta de nuevo.`)
    }
  }

  return (
    <Hoja abierta={abierta} onCerrar={cerrar} titulo="Agregar fotos" cerrable={!subiendo}>
      <input ref={entrada} type="file" accept="image/*" multiple hidden onChange={(e) => {
        elegidas(e.target.files)
        e.target.value = '' // permite elegir la misma foto otra vez
      }} />
      {pendientes.length === 0 && <GuiaPose fotos={fotos} />}

      {pendientes.map((p) => (
        <div key={p.clave} className="pendiente">
          <img src={p.vista} alt="" className="pendiente-vista" />
          <div className="pendiente-datos">
            <Etiquetas valor={p.etiqueta} onCambio={(e) => setPendientes((l) => l.map((x) =>
              x.clave === p.clave ? { ...x, etiqueta: e === 'TODAS' ? null : e } : x))} />
            {!subiendo && (
              <button type="button" className="enlace pequeno peligro-texto" onClick={() => {
                URL.revokeObjectURL(p.vista)
                setPendientes((l) => l.filter((x) => x.clave !== p.clave))
              }}>
                Quitar
              </button>
            )}
          </div>
        </div>
      ))}

      <button type="button" className={`boton ${pendientes.length ? 'secundario' : 'grande'} ancho`} disabled={!!subiendo}
        onClick={() => entrada.current?.click()}>
        <Icono nombre="camara" tam={20} /> {pendientes.length ? 'Agregar otra' : 'Tomar o elegir foto'}
      </button>

      {pendientes.length > 0 && (
        <>
          <label className="campo">
            <span className="campo-etiqueta">Fecha de las fotos</span>
            <input type="date" value={fecha} max={hoyIso()} onChange={(e) => e.target.value && setFecha(e.target.value)} />
          </label>
          {error && <p className="error-campo">{error}</p>}
          <button type="button" className="boton grande ancho" disabled={!!subiendo} onClick={guardar}>
            {subiendo
              ? `Subiendo ${Math.min(subiendo.hecho + 1, subiendo.total)} de ${subiendo.total}…`
              : pendientes.length === 1 ? 'Guardar foto' : `Guardar ${pendientes.length} fotos`}
          </button>
        </>
      )}
    </Hoja>
  )
}
