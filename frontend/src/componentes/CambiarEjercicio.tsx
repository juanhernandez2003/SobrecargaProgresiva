import { useEffect, useMemo, useState } from 'react'
import type { EjercicioCatalogo, Medida, PlanEjercicio } from '../api/tipos'
import { uuid } from '../dominio/formato'
import { cargarCatalogo, cargarPlanSustituto, catalogoCacheado } from '../estado/datos'
import { completarPlanSustituto, sustituirEjercicio, volverAlOriginal, type SesionLocal } from '../estado/sesion'
import { Hoja } from './Hoja'
import { Icono } from './Icono'

const clave = (t: string) => t.trim().replace(/\s+/g, ' ').toLowerCase()

/**
 * RN-68: hacer otro ejercicio en lugar de `p` solo por hoy (p. ej. la máquina está ocupada). Se elige del
 * catálogo o se crea uno nuevo. La rutina no cambia y el historial del original queda intacto.
 */
export function CambiarEjercicio({
  abierta, p, sesion, onCerrar,
}: { abierta: boolean; p: PlanEjercicio; sesion: SesionLocal; onCerrar: () => void }) {
  const [catalogo, setCatalogo] = useState<EjercicioCatalogo[]>(() => catalogoCacheado() ?? [])
  const [sinRed, setSinRed] = useState(false)
  const [buscar, setBuscar] = useState('')
  const [medida, setMedida] = useState<Medida>(p.medida ?? 'REPS')
  const [unilateral, setUnilateral] = useState(!!p.unilateral)
  const original = p.original ?? p

  useEffect(() => {
    if (!abierta) return
    setBuscar('')
    cargarCatalogo().then(setCatalogo).then(() => setSinRed(false)).catch(() => setSinRed(true))
  }, [abierta])

  // Fuera: los ejercicios que ya están en la sesión (se hacen desde la lista) y el que se está cambiando
  const enSesion = useMemo(() => new Set(sesion.plan.map((x) => x.ejercicioId)), [sesion.plan])
  const opciones = useMemo(() => {
    const q = clave(buscar)
    return catalogo
      .filter((c) => !enSesion.has(c.id) && c.id !== original.ejercicioId)
      .filter((c) => !q || clave(c.nombre).includes(q))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  }, [catalogo, enSesion, buscar, original.ejercicioId])
  const existe = catalogo.some((c) => clave(c.nombre) === clave(buscar))
  const nombreNuevo = buscar.trim().replace(/\s+/g, ' ').slice(0, 60)

  function elegir(c: EjercicioCatalogo) {
    const plan = sustituirEjercicio(p.ejercicioId, {
      ejercicioId: c.id, nombre: c.nombre, medida: c.medida ?? 'REPS', unilateral: !!c.unilateral,
    }, false)
    onCerrar()
    // Su sesión anterior llega del servidor; sin red se queda como primera vez
    if (plan) {
      cargarPlanSustituto(sesion.diaRutinaId, original.ejercicioId, c.id).then(completarPlanSustituto).catch(() => undefined)
    }
  }

  function crear() {
    if (!nombreNuevo) return
    sustituirEjercicio(p.ejercicioId, { ejercicioId: uuid(), nombre: nombreNuevo, medida, unilateral }, true)
    onCerrar()
  }

  return (
    <Hoja abierta={abierta} onCerrar={onCerrar} titulo={`Hoy en lugar de ${original.nombre}`}>
      <div className="cambiar-ejercicio">
        <p className="tenue pequeno">
          Solo por hoy: la rutina no cambia y el historial de {original.nombre} queda como está. Se usan sus series y rango
          objetivo.
        </p>
        {p.original && (
          <button type="button" className="boton secundario" onClick={() => {
            volverAlOriginal(p.ejercicioId)
            onCerrar()
          }}>
            Volver a {original.nombre}
          </button>
        )}
        <label className="campo buscar-campo">
          <span className="sr-only">Buscar ejercicio</span>
          <Icono nombre="buscar" tam={18} />
          <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar o escribir uno nuevo"
            maxLength={60} autoCapitalize="sentences" enterKeyHint="search" />
        </label>
        {sinRed && catalogo.length === 0 && (
          <p className="tenue pequeno">Sin conexión: puedes crear uno nuevo escribiendo su nombre.</p>
        )}
        <ul className="lista-opciones">
          {opciones.map((c) => (
            <li key={c.id}>
              <button type="button" className="opcion" onClick={() => elegir(c)}>
                <span>{c.nombre}</span>
                <span className="tenue pequeno">
                  {c.medida === 'TIEMPO' ? 'Tiempo' : 'Reps'}{c.unilateral ? ' · unilateral' : ''}
                </span>
              </button>
            </li>
          ))}
          {opciones.length === 0 && !nombreNuevo && <li className="tenue pequeno">No hay más ejercicios en el catálogo.</li>}
        </ul>
        {nombreNuevo && !existe && (
          <div className="crear-sustituto">
            <p className="referencia-titulo">Nuevo: «{nombreNuevo}»</p>
            <div className="segmento" role="radiogroup" aria-label="Formato del ejercicio" data-valor={medida}>
              <span className="segmento-pulgar" aria-hidden />
              <button type="button" role="radio" aria-checked={medida === 'REPS'} className={medida === 'REPS' ? 'activa' : ''}
                onClick={() => setMedida('REPS')}>
                Repeticiones
              </button>
              <button type="button" role="radio" aria-checked={medida === 'TIEMPO'} className={medida === 'TIEMPO' ? 'activa' : ''}
                onClick={() => setMedida('TIEMPO')}>
                Tiempo
              </button>
            </div>
            <label className="interruptor">
              <span className="interruptor-texto"><span>Unilateral</span></span>
              <input type="checkbox" role="switch" checked={unilateral} onChange={(e) => setUnilateral(e.target.checked)} />
              <span className="interruptor-pista" aria-hidden />
            </label>
            <button type="button" className="boton" onClick={crear}>Crear y usar hoy</button>
          </div>
        )}
      </div>
    </Hoja>
  )
}
