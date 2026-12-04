import { useEffect, useState } from 'react'
import type { Medida, PlanEjercicio, SerieDto, Unidad } from '../api/tipos'
import { CampoPeso, pesoEnKg, valorInicial, type ValorPeso } from '../componentes/CampoPeso'
import { CampoTiempo, TIEMPO_MAX_SEG } from '../componentes/CampoTiempo'
import { dropDesde, EditorDrops, validarDrops, type DropForm } from '../componentes/EditorDrops'
import { Hoja } from '../componentes/Hoja'
import { Icono } from '../componentes/Icono'
import { SelectorVista } from '../componentes/SelectorVista'
import { Stepper } from '../componentes/Stepper'
import {
  duracion, duracionEditable, etiquetaUnidad, fechaCorta, leerDuracion, leerNumero, mmss, numPeso, textoObjetivo, textoPeso,
  textoSerie, unidadDe, unidadVisible, type Vista,
} from '../dominio/formato'
import { evaluarSobrecarga } from '../dominio/sobrecarga'
import {
  borrarSerie, editarSerie, empezarSeries, planeadas, registrarSerie, serieAdicional, seriesDe, terminarDescanso,
  terminarEjercicio, useSesion, volverALista, type SesionLocal,
} from '../estado/sesion'
import { useVista } from '../estado/vista'

const REPS_MAX = 200

const medidaDe = (p: PlanEjercicio): Medida => p.medida ?? 'REPS'

/** RN-18 y RN-45: peso en kg y reps (o segundos si el ejercicio es por tiempo), o null si algo no es válido. */
function validar(peso: ValorPeso, cantidadTxt: string, medida: Medida): { pesoKg: number; reps: number } | null {
  const pesoKg = pesoEnKg(peso)
  const reps = medida === 'TIEMPO' ? leerDuracion(cantidadTxt) : leerNumero(cantidadTxt)
  if (pesoKg === null || reps === null) return null
  const max = medida === 'TIEMPO' ? TIEMPO_MAX_SEG : REPS_MAX
  if (!Number.isInteger(reps) || reps < 1 || reps > max) return null
  return { pesoKg, reps }
}

/** RN-16 y RN-40: de dónde salen el peso y la unidad precargados de la serie n (vienen juntos). */
function pesoSugerido(p: PlanEjercicio, hoy: SerieDto[], n: number): { pesoKg: number; unidad: Unidad } {
  const anterior = p.anterior?.series ?? []
  const fuente = anterior[n - 1] ?? hoy[hoy.length - 1] ?? anterior[anterior.length - 1]
  if (fuente) return { pesoKg: fuente.peso, unidad: unidadDe(fuente) }
  return { pesoKg: p.pesoBase, unidad: p.unidad ?? 'KG' }
}

/** Mantiene la pantalla encendida durante el ejercicio (si el navegador lo permite). */
function useMantenerPantalla() {
  useEffect(() => {
    let candado: { release: () => Promise<void> } | null = null
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    const pedir = () => {
      if (document.visibilityState === 'visible' && nav.wakeLock) {
        nav.wakeLock.request('screen').then((c) => (candado = c)).catch(() => undefined)
      }
    }
    pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => {
      document.removeEventListener('visibilitychange', pedir)
      void candado?.release().catch(() => undefined)
    }
  }, [])
}

function useTic(activo: boolean) {
  const [, set] = useState(0)
  useEffect(() => {
    if (!activo) return
    const t = setInterval(() => set((x) => x + 1), 250)
    return () => clearInterval(t)
  }, [activo])
}

export function Ejercicio({ onVolver }: { onVolver: () => void }) {
  const sesion = useSesion()
  const vista = useVista()
  const [editando, setEditando] = useState<SerieDto | null>(null)
  const [confirmarFin, setConfirmarFin] = useState(false)
  useMantenerPantalla()
  useTic(sesion?.actual?.fase === 'descanso')

  const actual = sesion?.actual
  const p = sesion?.plan.find((x) => x.ejercicioId === actual?.ejercicioId)

  useEffect(() => {
    if (sesion && (!actual || !p)) onVolver()
  }, [sesion, actual, p, onVolver])

  if (!sesion || !actual || !p) return null

  const hoy = seriesDe(sesion, p.ejercicioId)
  const anterior = p.anterior?.series ?? []
  const total = planeadas(p)
  const n = hoy.length + 1
  const fase = actual.fase

  function volver() {
    volverALista()
    onVolver()
  }

  function pedirTerminar() {
    // RN-33
    if (hoy.length > 0 && hoy.length < total) setConfirmarFin(true)
    else {
      terminarEjercicio()
      onVolver()
    }
  }

  const subtitulo =
    fase === 'previa'
      ? `Objetivo ${p.seriesObjetivo} × ${textoObjetivo(p.repsMin, p.repsMax, medidaDe(p))}`
      : n > total || fase === 'evaluacion'
        ? `${hoy.length} de ${total} series${hoy.length > total ? ' (con adicionales)' : ''}`
        : `Serie ${n} de ${total}`

  return (
    <main className="pantalla ejercicio-pantalla">
      <header className="barra">
        <button type="button" className="boton-icono" onClick={volver} aria-label="Volver a los ejercicios">
          <Icono nombre="atras" />
        </button>
        <div className="barra-centro">
          <h1 className="barra-titulo">{p.nombre}</h1>
          <p className="barra-sub">{subtitulo}</p>
        </div>
        {fase !== 'previa' || hoy.length > 0 ? (
          <button type="button" className="boton pequeno secundario" onClick={pedirTerminar}>
            Terminar
          </button>
        ) : (
          <span className="barra-hueco" />
        )}
      </header>

      {fase === 'previa' && <Previa p={p} hoy={hoy} n={n} vista={vista} />}
      {fase === 'serie' && <FormSerie key={n} p={p} hoy={hoy} n={n} vista={vista} />}
      {fase === 'descanso' && <Descanso sesion={sesion} p={p} n={n} vista={vista} />}

      {hoy.length > 0 && (
        <section className="tarjeta">
          <div className="fila-entre">
            <h2 className="titulo-seccion">Hoy</h2>
            {fase !== 'previa' && <SelectorVista />}
          </div>
          <ul className="lista-series">
            {hoy.map((s) => (
              <li key={s.id}>
                <button type="button" className="fila-serie" onClick={() => setEditando(s)}>
                  <span className="serie-num">S{s.numero}</span>
                  <span className="serie-valor">{textoSerie(s, vista, medidaDe(p))}</span>
                  <span className="serie-descanso">
                    {s.descansoSeg !== null ? (
                      <>
                        <Icono nombre="reloj" tam={14} /> {mmss(s.descansoSeg)}
                      </>
                    ) : null}
                  </span>
                  <Icono nombre="lapiz" tam={16} />
                </button>
              </li>
            ))}
          </ul>
          <p className="tenue pequeno">Toca una serie para corregirla o borrarla.</p>
        </section>
      )}

      {fase === 'previa' && (
        <div className="pie">
          <button type="button" className="boton grande" onClick={empezarSeries}>
            {hoy.length > 0 ? `Continuar · serie ${n}` : 'Empezar'}
          </button>
        </div>
      )}
      {fase === 'descanso' && (
        <div className="pie">
          <button type="button" className="boton grande" onClick={terminarDescanso}>
            Empezar serie {n}
          </button>
        </div>
      )}

      <Evaluacion abierta={fase === 'evaluacion'} p={p} hoy={hoy} anterior={anterior} vista={vista} onSiguiente={() => {
        terminarEjercicio()
        onVolver()
      }} />

      <EditarSerie serie={editando} medida={medidaDe(p)} onCerrar={() => setEditando(null)} />

      <Hoja abierta={confirmarFin} onCerrar={() => setConfirmarFin(false)} centrada titulo="¿Terminar el ejercicio?">
        <p className="dialogo-texto">
          Te {total - hoy.length === 1 ? 'falta 1 serie' : `faltan ${total - hoy.length} series`} de las {total} de la
          sesión anterior.
        </p>
        <div className="dialogo-acciones">
          <button type="button" className="boton secundario" onClick={() => setConfirmarFin(false)}>
            Seguir
          </button>
          <button type="button" className="boton peligro" onClick={() => {
            setConfirmarFin(false)
            terminarEjercicio()
            onVolver()
          }}>
            Terminar igual
          </button>
        </div>
      </Hoja>
    </main>
  )
}

/** Antes de empezar: lo que hiciste la sesión anterior (paso d del flujo). */
function Previa({ p, hoy, n, vista }: { p: PlanEjercicio; hoy: SerieDto[]; n: number; vista: Vista }) {
  const anterior = p.anterior
  const unidadBase = p.unidad ?? 'KG'
  return (
    <section className="tarjeta">
      {anterior ? (
        <>
          <div className="fila-entre">
            <h2 className="titulo-seccion">Sesión anterior · {fechaCorta(anterior.fecha)}</h2>
            <SelectorVista />
          </div>
          <ul className="lista-series">
            {anterior.series.map((s) => (
              <li key={s.id} className={`fila-serie estatica ${s.numero === n && hoy.length > 0 ? 'siguiente' : ''}`}>
                <span className="serie-num">S{s.numero}</span>
                <span className="serie-valor">{textoSerie(s, vista, medidaDe(p))}</span>
                <span className="serie-descanso">
                  {s.descansoSeg !== null && (
                    <>
                      <Icono nombre="reloj" tam={14} /> {mmss(s.descansoSeg)}
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <h2 className="titulo-seccion">Primera vez</h2>
          <p className="tenue">
            No hay una sesión anterior de este ejercicio en este día. Lo que hagas hoy será la referencia.
          </p>
          <p>
            Objetivo: {p.seriesObjetivo} series de {textoObjetivo(p.repsMin, p.repsMax, medidaDe(p))}
            {p.pesoBase > 0 ? ` · ${textoPeso(p.pesoBase, unidadVisible(vista, unidadBase), unidadVisible(vista, unidadBase) === unidadBase)}` : ''}
          </p>
        </>
      )}
    </section>
  )
}

/** Referencia de la serie n de la sesión anterior (RN-15), en la unidad de la vista (RN-41). */
function Referencia({ p, n, titulo, vista }: { p: PlanEjercicio; n: number; titulo: string; vista: Vista }) {
  const anterior = p.anterior?.series ?? []
  const ref = anterior[n - 1]
  const ultima = anterior[anterior.length - 1]
  return (
    <section className="tarjeta referencia entra">
      <p className="referencia-titulo">{titulo}</p>
      {ref ? (
        <>
          <p className="referencia-valor">{textoSerie(ref, vista, medidaDe(p))}</p>
          <p className="tenue">
            Sesión anterior · {fechaCorta(p.anterior!.fecha)}
            {ref.descansoSeg !== null ? ` · descansaste ${mmss(ref.descansoSeg)}` : ''}
          </p>
        </>
      ) : p.anterior ? (
        <>
          <p className="referencia-valor tenue">Sin datos para esta serie</p>
          {ultima && <p className="tenue pequeno">Última de la sesión anterior: {textoSerie(ultima, vista, medidaDe(p))}</p>}
        </>
      ) : (
        <>
          <p className="referencia-valor tenue">–</p>
          <p className="tenue pequeno">Primera vez · objetivo {textoObjetivo(p.repsMin, p.repsMax, medidaDe(p))}</p>
        </>
      )}
    </section>
  )
}

function FormSerie({ p, hoy, n, vista }: { p: PlanEjercicio; hoy: SerieDto[]; n: number; vista: Vista }) {
  const [peso, setPeso] = useState<ValorPeso>(() => {
    const s = pesoSugerido(p, hoy, n)
    return valorInicial(s.pesoKg, s.unidad)
  })
  const [reps, setReps] = useState('')
  const [drops, setDrops] = useState<DropForm[]>([])
  const medida = medidaDe(p)
  const ref = p.anterior?.series[n - 1]
  const repsGuia = ref?.reps ?? null
  const valido = validar(peso, reps, medida)
  const { listos } = validarDrops(drops, peso)

  return (
    <>
      <Referencia p={p} n={n} vista={vista} titulo={`Serie ${n}${n > planeadas(p) ? ' · adicional' : ''}`} />
      <section className="tarjeta formulario-serie">
        <CampoPeso valor={peso} onCambio={setPeso} />
        {medida === 'TIEMPO' ? (
          <CampoTiempo valor={reps} onCambio={setReps} guia={repsGuia} porDefecto={p.repsMin} />
        ) : (
        <Stepper
          etiqueta="Reps"
          valor={reps}
          onCambio={setReps}
          paso={1}
          min={1}
          max={REPS_MAX}
          placeholder={repsGuia !== null ? String(repsGuia) : `${p.repsMin}`}
          // RN-17: con el campo vacío, + pone las anteriores + 1 y − las anteriores − 1
          alVacio={(d) => (repsGuia !== null ? repsGuia + d : p.repsMin)}
        />
        )}
        {medida === 'REPS' && (
          <EditorDrops drops={drops} onCambio={setDrops} pesoSerie={peso} guias={ref?.drops ?? []} />
        )}
        <button
          type="button"
          className="boton grande"
          disabled={!valido || !listos}
          onClick={() => valido && listos && registrarSerie(valido.pesoKg, valido.reps, peso.unidad, listos)}
        >
          Terminar serie
        </button>
      </section>
    </>
  )
}

function Descanso({ sesion, p, n, vista }: { sesion: SesionLocal; p: PlanEjercicio; n: number; vista: Vista }) {
  const inicio = sesion.actual?.descansoInicio ?? Date.now()
  const seg = (Date.now() - inicio) / 1000
  const anteriorDescanso = p.anterior?.series[n - 2]?.descansoSeg ?? null
  return (
    <>
      <section className="tarjeta descanso entra">
        <p className="referencia-titulo">Descanso después de la serie {n - 1}</p>
        <p className="cronometro" aria-live="off">
          {mmss(seg)}
        </p>
        {anteriorDescanso !== null && (
          <p className="tenue">
            La vez pasada: {mmss(anteriorDescanso)}
            {seg > anteriorDescanso && <span className="delta baja"> · +{mmss(seg - anteriorDescanso)}</span>}
          </p>
        )}
        {seg > 1800 && <p className="tenue pequeno">Más de 30 min: este descanso no se registrará.</p>}
      </section>
      <Referencia p={p} n={n} vista={vista} titulo={`Siguiente: serie ${n}${n > planeadas(p) ? ' · adicional' : ''}`} />
    </>
  )
}

/** RN-28 a RN-30 y RN-42: pop-up al terminar la última serie planeada o una adicional. */
function Evaluacion({
  abierta, p, hoy, anterior, vista, onSiguiente,
}: {
  abierta: boolean
  p: PlanEjercicio
  hoy: SerieDto[]
  anterior: SerieDto[]
  vista: Vista
  onSiguiente: () => void
}) {
  const e = evaluarSobrecarga(anterior, hoy)
  const tiempo = medidaDe(p) === 'TIEMPO'
  const ultima = hoy[hoy.length - 1]
  const original = ultima ? unidadDe(ultima) : 'KG'
  // RN-42: la regla compara en kg; aquí solo se muestran los valores en la unidad elegida.
  const u = unidadVisible(vista, original)
  const v = (pesoKg: number) => numPeso(pesoKg, u, false)
  const et = etiquetaUnidad(u)
  // RN-46: por tiempo, el volumen es peso × segundos y la cantidad son segundos
  const etVol = tiempo ? `${et}·s` : et
  const cant = (n: number) => (tiempo ? duracion(n) : `${n} ${n === 1 ? 'rep' : 'reps'}`)
  const total = tiempo ? 'Tiempo total' : 'Reps totales'
  const titulo =
    e.resultado === 'LOGRADA'
      ? '¡Sobrecarga lograda!'
      : e.resultado === 'PRIMERA_VEZ'
        ? 'Primera vez registrada'
        : 'No superaste la sesión anterior'

  return (
    <Hoja abierta={abierta} onCerrar={() => undefined} centrada cerrable={false} titulo={titulo}>
      <div className={`evaluacion ${e.resultado === 'NO_LOGRADA' ? 'ambar' : 'verde'}`}>
        {e.resultado === 'PRIMERA_VEZ' && (
          <p>Lo que hiciste hoy en {p.nombre} queda como referencia para la próxima vez.</p>
        )}
        {e.resultado === 'LOGRADA' && (
          <ul className="lista-simple">
            {e.superoPeso && (
              <li>
                Subiste el peso máximo: {v(e.pesoMaxAnterior)} → <b>{v(e.pesoMaxHoy)} {et}</b>
              </li>
            )}
            {e.superoVolumen && !e.comparaPorReps && (
              <li>
                Más volumen: {v(e.volumenAnterior)} → <b>{v(e.volumenHoy)} {etVol}</b>
              </li>
            )}
            {e.superoVolumen && e.comparaPorReps && (
              <li>
                Más {tiempo ? 'tiempo total' : 'reps totales'}: {tiempo ? duracion(e.repsAnterior) : e.repsAnterior} →{' '}
                <b>{tiempo ? duracion(e.repsHoy) : e.repsHoy}</b>
              </li>
            )}
          </ul>
        )}
        {e.resultado === 'NO_LOGRADA' && (
          <>
            {e.comparaPorReps ? (
              <p>
                {total}: {tiempo ? duracion(e.repsHoy) : e.repsHoy} de {tiempo ? duracion(e.repsAnterior) : e.repsAnterior}
                {e.repsHoy === e.repsAnterior ? ' (igualar no cuenta)' : ''}.
              </p>
            ) : (
              <p>
                {e.volumenFaltante === 0 ? (
                  <>Igualaste la sesión anterior ({v(e.volumenAnterior)} {etVol} de volumen). Igualar no cuenta como sobrecarga.</>
                ) : (
                  <>
                    Volumen: {v(e.volumenHoy)} de {v(e.volumenAnterior)} {etVol}. Te faltan <b>{v(e.volumenFaltante)} {etVol}</b>.
                  </>
                )}
              </p>
            )}
            {e.repsNecesarias !== null && (
              <p className="sugerencia">
                {e.comparaPorReps
                  ? `Necesitas ${cant(e.repsNecesarias)} en una serie adicional.`
                  : `Con ${textoPeso(e.pesoReferencia ?? 0, u, u === original)} necesitas ${cant(e.repsNecesarias)} en una serie adicional.`}
              </p>
            )}
          </>
        )}
      </div>
      <div className="dialogo-acciones">
        <button type="button" className={`boton ${e.resultado === 'NO_LOGRADA' ? '' : 'secundario'}`} onClick={serieAdicional}>
          Serie adicional
        </button>
        <button type="button" className={`boton ${e.resultado === 'NO_LOGRADA' ? 'secundario' : ''}`} onClick={onSiguiente}>
          Siguiente ejercicio
        </button>
      </div>
    </Hoja>
  )
}

function EditarSerie({ serie, medida, onCerrar }: { serie: SerieDto | null; medida: Medida; onCerrar: () => void }) {
  return (
    <Hoja abierta={serie !== null} onCerrar={onCerrar} titulo={serie ? `Corregir serie ${serie.numero}` : undefined}>
      {serie && <EditarSerieForm key={serie.id} serie={serie} medida={medida} onCerrar={onCerrar} />}
    </Hoja>
  )
}

function EditarSerieForm({ serie, medida, onCerrar }: { serie: SerieDto; medida: Medida; onCerrar: () => void }) {
  const [peso, setPeso] = useState<ValorPeso>(() => valorInicial(serie.peso, unidadDe(serie)))
  const [reps, setReps] = useState(medida === 'TIEMPO' ? duracionEditable(serie.reps) : String(serie.reps))
  const [drops, setDrops] = useState<DropForm[]>(() => (serie.drops ?? []).map(dropDesde))
  const valido = validar(peso, reps, medida)
  const { listos } = validarDrops(drops, peso)
  return (
    <div className="formulario-serie">
      <CampoPeso valor={peso} onCambio={setPeso} />
      {medida === 'TIEMPO' ? (
        <CampoTiempo valor={reps} onCambio={setReps} guia={serie.reps} />
      ) : (
        <Stepper etiqueta="Reps" valor={reps} onCambio={setReps} paso={1} min={1} max={REPS_MAX} />
      )}
      {medida === 'REPS' && <EditorDrops drops={drops} onCambio={setDrops} pesoSerie={peso} />}
      <button type="button" className="boton grande" disabled={!valido || !listos} onClick={() => {
        if (valido && listos) editarSerie(serie.id, valido.pesoKg, valido.reps, peso.unidad, listos)
        onCerrar()
      }}>
        Guardar
      </button>
      <button type="button" className="boton peligro-texto" onClick={() => {
        borrarSerie(serie.id)
        onCerrar()
      }}>
        Borrar serie
      </button>
    </div>
  )
}
