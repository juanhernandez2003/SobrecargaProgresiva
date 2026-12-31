import { useEffect, useState } from 'react'
import { Comparacion } from '../componentes/Comparacion'
import { TarjetaTransicion, transicionDe } from '../componentes/DescansoEntreEjercicios'
import { EstadoSync } from '../componentes/EstadoSync'
import { Fondo } from '../componentes/Fondo'
import { Icono } from '../componentes/Icono'
import { Hoja } from '../componentes/Hoja'
import { Insignia } from '../componentes/Insignia'
import { SelectorVista } from '../componentes/SelectorVista'
import { textoMeta } from '../componentes/Sugerencia'
import { estancado, sugerencia } from '../dominio/progresion'
import { useVista } from '../estado/vista'
import { colorDiaTexto, mmss, reloj, resumenAnterior, resumenSeries } from '../dominio/formato'
import { evaluarSobrecarga } from '../dominio/sobrecarga'
import {
  abrirEjercicio, estadoEjercicio, finalizarSesion, hayEjercicioEnCurso, planeadas, segundosEntreno, segundosTransicion,
  seriesDe, siguienteEjercicio, useSesion,
  type UltimaFinalizada,
} from '../estado/sesion'

function useReloj(ms = 1000) {
  const [, setTic] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setTic((x) => x + 1), ms)
    return () => clearInterval(t)
  }, [ms])
}

export function Sesion({
  onAbrirEjercicio, onTerminada,
}: {
  onAbrirEjercicio: () => void
  onTerminada: (ultima: UltimaFinalizada | null) => void
}) {
  const sesion = useSesion()
  const vista = useVista()
  const [abiertos, setAbiertos] = useState<Set<string>>(new Set())
  const [confirmando, setConfirmando] = useState(false)
  useReloj()

  if (!sesion) return null

  const faltan = sesion.plan.filter((p) => estadoEjercicio(sesion, p.ejercicioId) !== 'terminado').length
  const sinSeries = sesion.series.length === 0
  // RN-53: tiempo de entreno, del primer "Empezar" de un ejercicio al final del último
  const entreno = segundosEntreno(sesion)
  const entrenoCorre = entreno !== null && (hayEjercicioEnCurso(sesion) || !sesion.entrenoFin)
  // RN-64: descanso entre ejercicios en marcha
  const transicion = segundosTransicion(sesion)

  function terminar() {
    // RN-34: advertencia si faltan ejercicios o no hay series
    if (faltan > 0 || sinSeries) setConfirmando(true)
    else onTerminada(finalizarSesion())
  }

  function alternar(id: string) {
    setAbiertos((prev) => {
      const nuevo = new Set(prev)
      if (nuevo.has(id)) nuevo.delete(id)
      else nuevo.add(id)
      return nuevo
    })
  }

  return (
    <main className="pantalla">
      <Fondo foto="luces" />
      <header className="barra">
        <div>
          <p className="barra-sub">
            <span className={`entreno ${entrenoCorre ? 'corre' : ''}`} aria-label="Tiempo de entreno">
              <Icono nombre="reloj" tam={12} /> {entreno === null ? 'Sin empezar' : reloj(entreno)}
            </span>{' '}
            · Día {sesion.diaPosicion}
          </p>
          <h1 className="barra-titulo" style={{ color: colorDiaTexto(sesion.diaNombre) }}>
            {sesion.diaNombre}
          </h1>
        </div>
        <button type="button" className="boton pequeno secundario" onClick={terminar}>
          Terminar sesión
        </button>
      </header>

      <EstadoSync />

      <div className="fila-vista">
        <SelectorVista />
      </div>

      {transicion !== null && (
        <TarjetaTransicion
          seg={transicion}
          tras={sesion.plan.find((p) => p.ejercicioId === sesion.transicion?.tras)}
          siguiente={siguienteEjercicio(sesion)}
          onIr={(p) => {
            abrirEjercicio(p.ejercicioId)
            onAbrirEjercicio()
          }}
        />
      )}

      <ul className="lista-ejercicios">
        {sesion.plan.map((p) => {
          const estado = estadoEjercicio(sesion, p.ejercicioId)
          const hoy = seriesDe(sesion, p.ejercicioId)
          const evaluacion = evaluarSobrecarga(p.anterior?.series, hoy)
          const enDescanso = sesion.actual?.ejercicioId === p.ejercicioId && sesion.actual.fase === 'descanso'
          const clase =
            estado === 'terminado' ? (evaluacion.resultado === 'NO_LOGRADA' ? 'ambar' : 'verde') : estado === 'en_curso' ? 'activo' : ''
          return (
            <li key={p.ejercicioId} className={`ejercicio ${clase}`}>
              <button type="button" className="ejercicio-boton" onClick={() => {
                abrirEjercicio(p.ejercicioId)
                onAbrirEjercicio()
              }}>
                <div className="fila-entre">
                  <h2 className="ejercicio-nombre">{p.nombre}</h2>
                  {estado === 'terminado' && (
                    <Insignia resultado={evaluacion.resultado} incompleto={hoy.length < planeadas(p)} />
                  )}
                  {estado === 'en_curso' && (
                    <span className="insignia azul">
                      {enDescanso && sesion.actual?.descansoInicio
                        ? `Descanso ${mmss((Date.now() - sesion.actual.descansoInicio) / 1000)}`
                        : 'En curso'}
                    </span>
                  )}
                </div>
                {p.original && (
                  <p className="ejercicio-detalle en-lugar-linea">
                    <Icono nombre="cambiar" tam={12} /> en lugar de {p.original.nombre}
                  </p>
                )}
                <p className="ejercicio-detalle">
                  <span className="tenue">Anterior</span> {resumenAnterior(p.anterior, vista, p.medida ?? 'REPS')}
                  {p.anteriorDia ? <span className="tenue"> · en {p.anteriorDia}</span> : null}
                </p>
                {estado === 'pendiente' && (() => {
                  // RN-66: lo que toca hoy, y RN-67: aviso de estancamiento
                  const sug = sugerencia(p, (sesion.descargas ?? []).includes(p.ejercicioId))
                  return (
                    <>
                      {sug && (
                        <p className={`ejercicio-detalle meta-linea ${sug.tipo}`}>
                          <span className="tenue">{sug.tipo === 'subir' ? 'Sube' : sug.tipo === 'descarga' ? 'Descarga' : 'Meta'}</span>{' '}
                          {textoMeta(p, sug, vista)}
                        </p>
                      )}
                      {estancado(p) && (
                        <p className="ejercicio-detalle estancado-linea">
                          {p.sesionesSinSobrecarga} sesiones sin sobrecarga
                        </p>
                      )}
                    </>
                  )
                })()}
                {hoy.length > 0 && (
                  <p className="ejercicio-detalle">
                    <span className="tenue">Hoy</span> {resumenSeries(hoy, vista, p.medida ?? 'REPS')}
                  </p>
                )}
                {transicionDe(hoy) !== null && (
                  <p className="ejercicio-detalle tenue pequeno">
                    <Icono nombre="reloj" tam={12} /> {mmss(transicionDe(hoy)!)} de descanso antes de empezarlo
                  </p>
                )}
              </button>
              {estado === 'terminado' && p.anterior && (
                <>
                  <button type="button" className="enlace pequeno" onClick={() => alternar(p.ejercicioId)}>
                    {abiertos.has(p.ejercicioId) ? 'Ocultar sobrecarga' : 'Ver sobrecarga'}
                  </button>
                  {abiertos.has(p.ejercicioId) && (
                    <Comparacion anterior={p.anterior.series} hoy={hoy} evaluacion={evaluacion} vista={vista} medida={p.medida ?? 'REPS'} />
                  )}
                </>
              )}
            </li>
          )
        })}
      </ul>

      <div className="pie">
        <button type="button" className="boton grande secundario" onClick={terminar}>
          Terminar sesión
        </button>
      </div>

      <Hoja abierta={confirmando} onCerrar={() => setConfirmando(false)} centrada
        titulo={sinSeries ? 'No registraste ninguna serie' : '¿Terminar la sesión?'}>
        <p className="dialogo-texto">
          {sinSeries
            ? 'La sesión se descartará: no aparecerá en el calendario ni contará para el ciclo.'
            : `Te ${faltan === 1 ? 'queda 1 ejercicio' : `quedan ${faltan} ejercicios`} sin terminar.`}
        </p>
        <div className="dialogo-acciones">
          <button type="button" className="boton secundario" onClick={() => setConfirmando(false)}>
            Seguir entrenando
          </button>
          <button type="button" className="boton peligro" onClick={() => {
            setConfirmando(false)
            onTerminada(finalizarSesion())
          }}>
            {sinSeries ? 'Descartar' : 'Terminar igual'}
          </button>
        </div>
      </Hoja>
    </main>
  )
}
