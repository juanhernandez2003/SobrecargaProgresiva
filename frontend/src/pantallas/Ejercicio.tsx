import { useEffect, useState, type CSSProperties } from 'react'
import type { LadoDto, Medida, PlanEjercicio, SerieDto, Unidad } from '../api/tipos'
import { CambiarEjercicio } from '../componentes/CambiarEjercicio'
import { CampoPeso, pesoEnKg, valorInicial, valorPreferido, type ValorPeso } from '../componentes/CampoPeso'
import { CampoPesoMixto, leerPesoMixto, partesIniciales } from '../componentes/CampoPesoMixto'
import { CampoTiempo, TIEMPO_MAX_SEG } from '../componentes/CampoTiempo'
import { TransicionCompacta, transicionDe } from '../componentes/DescansoEntreEjercicios'
import { dropDesde, EditorDrops, validarDrops, type DropForm } from '../componentes/EditorDrops'
import { Fondo, type Foto } from '../componentes/Fondo'
import { Hoja } from '../componentes/Hoja'
import { Icono } from '../componentes/Icono'
import { SelectorVista } from '../componentes/SelectorVista'
import { TarjetaEstancamiento, TarjetaSugerencia, textoMeta } from '../componentes/Sugerencia'
import { Stepper } from '../componentes/Stepper'
import {
  colorDia, duracion, duracionEditable, etiquetaUnidad, fechaCorta, leerDuracion, leerNumero, mmss, numPeso, textoObjetivo, textoPeso,
  textoSerie, unidadDe, unidadVisible, type Vista,
} from '../dominio/formato'
import { estancado, pesoSegunSugerencia, sugerencia, type Sugerencia } from '../dominio/progresion'
import { evaluarSobrecarga } from '../dominio/sobrecarga'
import {
  alternarDescarga, borrarSerie, editarSerie, empezarSeries, planeadas, registrarSerie, segundosTransicion, serieAdicional, seriesDe, terminarDescanso,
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

/** RN-69: como `validar`, con el peso armado por partes. */
function validarMixto(partes: ValorPeso[], cantidadTxt: string, medida: Medida) {
  const peso = leerPesoMixto(partes)
  const reps = medida === 'TIEMPO' ? leerDuracion(cantidadTxt) : leerNumero(cantidadTxt)
  if (peso === null || reps === null) return null
  const max = medida === 'TIEMPO' ? TIEMPO_MAX_SEG : REPS_MAX
  if (!Number.isInteger(reps) || reps < 1 || reps > max) return null
  return { ...peso, reps }
}

type Lado = 'izq' | 'der'

/**
 * RN-16 y RN-40: de dónde salen el peso y la unidad precargados de la serie n (vienen juntos).
 * RN-52: en un ejercicio unilateral, cada lado sale del mismo lado de esa serie (si la serie era bilateral, de ella).
 */
function pesoSugerido(
  p: PlanEjercicio, hoy: SerieDto[], n: number, lado: Lado = 'der', sug: Sugerencia | null = null,
): { pesoKg: number; unidad: Unidad; sumado: boolean } {
  const anterior = p.anterior?.series ?? []
  const fuente = anterior[n - 1] ?? hoy[hoy.length - 1] ?? anterior[anterior.length - 1]
  const valor: LadoDto | undefined = lado === 'izq' && fuente?.izquierda ? fuente.izquierda : fuente
  if (!valor) return { pesoKg: p.pesoBase, unidad: p.unidad ?? 'KG', sumado: false }
  // RN-69: un peso sumado (kg + lb) llega como su total, sin decimales de conversión
  const sumado = valor === fuente && !!fuente?.desglose
  // `unidad` es la de registro: en ella va el disco de más; el campo se muestra en la preferida (RN-71)
  const unidad = unidadDe(valor)
  // RN-66: la serie n de la vez pasada, con un disco más (o 10 % menos en descarga, RN-67) si toca
  const cambiado = fuente === anterior[n - 1] ? pesoSegunSugerencia(sug, n, valor.peso, unidad) : null
  return { pesoKg: cambiado ?? valor.peso, unidad, sumado }
}

/** RN-17 y RN-45: reps (o tiempo) de una serie o de un lado, con la serie anterior como guía. */
function CampoCantidad({
  medida, valor, onCambio, guia, repsMin, etiqueta, meta = null,
}: {
  medida: Medida
  valor: string
  onCambio: (v: string) => void
  guia: number | null
  repsMin: number
  etiqueta?: string
  /** RN-66: meta de hoy; reemplaza a la guía como placeholder y punto de partida de −/+. */
  meta?: number | null
}) {
  if (medida === 'TIEMPO') {
    return <CampoTiempo valor={valor} onCambio={onCambio} guia={guia} porDefecto={repsMin} etiqueta={etiqueta ?? 'Tiempo'} meta={meta} />
  }
  if (meta !== null) {
    return (
      <Stepper etiqueta={etiqueta ?? 'Reps'} sufijo="reps" valor={valor} onCambio={onCambio} paso={1} min={1} max={REPS_MAX}
        placeholder={String(meta)}
        // RN-66: con el campo vacío, + pone la meta y − una menos
        alVacio={(d) => (d > 0 ? meta : Math.max(1, meta - 1))} />
    )
  }
  return (
    <Stepper
      etiqueta={etiqueta ?? 'Reps'}
      sufijo="reps"
      valor={valor}
      onCambio={onCambio}
      paso={1}
      min={1}
      max={REPS_MAX}
      placeholder={guia !== null ? String(guia) : `${repsMin}`}
      // RN-17: con el campo vacío, + pone las anteriores + 1 y − las anteriores − 1
      alVacio={(d) => (guia !== null ? guia + d : repsMin)}
    />
  )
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
  const [cambiando, setCambiando] = useState(false)
  // RN-64: en la previa también corre el descanso entre ejercicios
  useTic(sesion?.actual?.fase === 'descanso' || (sesion?.actual?.fase === 'previa' && !!sesion?.transicion))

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
  // RN-66 y RN-67: lo que toca hoy (con descarga si se eligió)
  const descarga = (sesion.descargas ?? []).includes(p.ejercicioId)
  const sug = sugerencia(p, descarga)

  const foto: Foto =
    fase === 'previa' ? 'ladrillo'
      : fase === 'descanso' ? 'mancuernas'
        : fase === 'evaluacion' ? (evaluarSobrecarga(anterior, hoy).resultado === 'NO_LOGRADA' ? 'ladrillo' : 'luces')
          : p.unilateral ? 'luces' : medidaDe(p) === 'TIEMPO' ? 'ladrillo' : 'espejo'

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
    <main className="pantalla ejercicio-pantalla" style={{ '--dia': colorDia(sesion.diaNombre) } as CSSProperties}>
      <Fondo foto={foto} />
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

      {fase === 'previa' && sesion.transicion && sesion.transicion.tras !== p.ejercicioId && (
        <TransicionCompacta seg={segundosTransicion(sesion) ?? 0} vezPasada={transicionDe(p.anterior?.series ?? [])} />
      )}
      {fase === 'previa' && (
        <Previa p={p} hoy={hoy} n={n} vista={vista} sug={sug} descarga={descarga} onCambiar={() => setCambiando(true)} />
      )}
      {fase === 'serie' && <FormSerie key={`${n}-${descarga}`} p={p} hoy={hoy} n={n} vista={vista} sug={sug} />}
      {fase === 'descanso' && <Descanso sesion={sesion} p={p} n={n} vista={vista} sug={sug} />}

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

      <CambiarEjercicio abierta={cambiando} p={p} sesion={sesion} onCerrar={() => setCambiando(false)} />

      <EditarSerie serie={editando} medida={medidaDe(p)} unilateral={!!p.unilateral} onCerrar={() => setEditando(null)} />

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
function Previa({
  p, hoy, n, vista, sug, descarga, onCambiar,
}: {
  p: PlanEjercicio
  hoy: SerieDto[]
  n: number
  vista: Vista
  sug: Sugerencia | null
  descarga: boolean
  onCambiar: () => void
}) {
  const anterior = p.anterior
  const unidadBase = p.unidad ?? 'KG'
  const sinEmpezar = hoy.length === 0
  return (
    <>
    {p.original && (
      <section className="tarjeta en-lugar-de">
        <p>
          <Icono nombre="cambiar" tam={14} /> Hoy en lugar de <b>{p.original.nombre}</b>
        </p>
        {sinEmpezar && (
          <button type="button" className="enlace pequeno" onClick={onCambiar}>Cambiar</button>
        )}
      </section>
    )}
    {sinEmpezar && estancado(p) && (
      <TarjetaEstancamiento sesiones={p.sesionesSinSobrecarga ?? 0} descarga={descarga} puedeCambiar
        onDescarga={() => alternarDescarga(p.ejercicioId)} onCambiar={onCambiar} />
    )}
    {sug && <TarjetaSugerencia p={p} s={sug} vista={vista} />}
    <section className="tarjeta">
      {anterior ? (
        <>
          <div className="fila-entre">
            <h2 className="titulo-seccion">
              Sesión anterior · {fechaCorta(anterior.fecha)}{p.anteriorDia ? ` · en ${p.anteriorDia}` : ''}
            </h2>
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
    {sinEmpezar && !p.original && (
      <button type="button" className="enlace cambiar-enlace" onClick={onCambiar}>
        <Icono nombre="cambiar" tam={16} /> ¿Máquina ocupada? Cambiar por otro ejercicio hoy
      </button>
    )}
    </>
  )
}

/**
 * RN-15 y RN-66: lo que toca en la serie n. Manda la meta de hoy; lo de la sesión anterior va debajo, más pequeño, en la
 * unidad de la vista (RN-41). Sin meta, manda la serie anterior. `encendida` la pinta con el color del día de rutina.
 */
function Referencia({
  p, n, titulo, vista, sug, encendida = false,
}: { p: PlanEjercicio; n: number; titulo: string; vista: Vista; sug: Sugerencia | null; encendida?: boolean }) {
  const anterior = p.anterior?.series ?? []
  const ref = anterior[n - 1]
  const ultima = anterior[anterior.length - 1]
  const medida = medidaDe(p)
  const meta = sug && sug.metas[n - 1] !== undefined ? textoMetaSerie(p, sug, n, vista) : null
  const descanso = ref && ref.descansoSeg !== null ? ` · descanso ${mmss(ref.descansoSeg)}` : ''

  let valor: string
  let detalle: string | null = null
  if (meta !== null) {
    valor = meta
    if (ref) detalle = `La vez pasada: ${textoSerie(ref, vista, medida)}${descanso}`
  } else if (ref) {
    valor = textoSerie(ref, vista, medida)
    detalle = `La vez pasada · ${fechaCorta(p.anterior!.fecha)}${descanso}`
  } else if (p.anterior) {
    valor = 'Sin datos para esta serie'
    if (ultima) detalle = `Última de la sesión anterior: ${textoSerie(ultima, vista, medida)}`
  } else {
    valor = textoObjetivo(p.repsMin, p.repsMax, medida)
    detalle = 'Primera vez: este es tu objetivo'
  }
  return (
    <section className={`tarjeta referencia entra ${encendida ? 'encendida' : ''}`}>
      <p className="referencia-titulo">{titulo}</p>
      <p className={`referencia-valor ${valor.length > 12 ? 'larga' : ''}`}>{valor}</p>
      {detalle && <p className="referencia-detalle">{detalle}</p>}
    </section>
  )
}

/** RN-66: meta de la serie n: "45 lb × 8", "40 lb × 11", "0:45". */
function textoMetaSerie(p: PlanEjercicio, s: Sugerencia, n: number, vista: Vista): string {
  const medida = medidaDe(p)
  const sola = { ...s, metas: [s.metas[n - 1]], deTrabajo: [s.deTrabajo[n - 1] ?? false] }
  if (!s.deTrabajo[n - 1]) {
    // una serie que no fue con el peso de trabajo conserva su peso; solo se muestra la meta de reps
    return medida === 'TIEMPO' ? duracion(s.metas[n - 1]) : `${s.metas[n - 1]} reps`
  }
  return textoMeta(p, { ...sola, tipo: sola.tipo === 'subir' ? 'mantener' : sola.tipo }, vista)
}

function FormSerie({
  p, hoy, n, vista, sug,
}: { p: PlanEjercicio; hoy: SerieDto[]; n: number; vista: Vista; sug: Sugerencia | null }) {
  const unilateral = !!p.unilateral
  // RN-50: en un ejercicio unilateral, peso/reps son del lado derecho. RN-69: sin lados, el peso va por partes.
  // RN-71: el peso arranca en la unidad preferida (un peso sumado la vez pasada llega como su total)
  const [partes, setPartes] = useState<ValorPeso[]>(() => {
    const s = pesoSugerido(p, hoy, n, 'der', sug)
    return [valorPreferido(s.pesoKg, s.unidad, s.sumado)]
  })
  const peso = partes[0]
  const setPeso = (v: ValorPeso) => setPartes([v])
  const [reps, setReps] = useState('')
  const [pesoIzq, setPesoIzq] = useState<ValorPeso>(() => {
    const s = pesoSugerido(p, hoy, n, 'izq', sug)
    return valorPreferido(s.pesoKg, s.unidad, s.sumado)
  })
  const [repsIzq, setRepsIzq] = useState('')
  const [derechaTocada, setDerechaTocada] = useState(false)
  const [drops, setDrops] = useState<DropForm[]>([])
  const medida = medidaDe(p)
  const ref = p.anterior?.series[n - 1]
  const repsGuia = ref?.reps ?? null
  const repsGuiaIzq = ref ? (ref.izquierda?.reps ?? ref.reps) : null
  const meta = sug?.metas[n - 1] ?? null
  const metaIzq = sug?.metasIzq?.[n - 1] ?? meta
  const valido = unilateral ? validar(peso, reps, medida) : validarMixto(partes, reps, medida)
  const izq = unilateral ? validar(pesoIzq, repsIzq, medida) : null
  // RN-47: las bajadas se comparan con el total de la serie
  const pesoTotal = valido ? valorInicial(valido.pesoKg, peso.unidad) : peso
  const { listos } = validarDrops(unilateral ? [] : drops, pesoTotal)
  const listo = !!valido && !!listos && (!unilateral || !!izq)

  function guardar() {
    if (!valido || !listos) return
    if (unilateral) {
      if (izq) registrarSerie(valido.pesoKg, valido.reps, peso.unidad, [], { peso: izq.pesoKg, reps: izq.reps, unidad: pesoIzq.unidad })
    } else {
      const mixto = leerPesoMixto(partes)
      registrarSerie(valido.pesoKg, valido.reps, peso.unidad, listos, null, mixto?.desglose ?? null)
    }
  }

  return (
    <>
      <Referencia p={p} n={n} vista={vista} sug={sug} encendida
        titulo={n > planeadas(p) ? 'Serie adicional' : sug?.metas[n - 1] !== undefined ? 'Tu meta en esta serie' : `Serie ${n}`} />
      <section className="tarjeta formulario-serie">
        {unilateral ? (
          <>
            <div className="lado">
              <p className="lado-titulo">Izquierda</p>
              {/* RN-52: el peso de la derecha copia el de la izquierda hasta que lo cambies */}
              <CampoPeso valor={pesoIzq} onCambio={(v) => {
                setPesoIzq(v)
                if (!derechaTocada) setPeso(v)
              }} />
              <CampoCantidad medida={medida} valor={repsIzq} onCambio={setRepsIzq} guia={repsGuiaIzq} repsMin={p.repsMin} meta={metaIzq} />
            </div>
            <div className="lado">
              <p className="lado-titulo">Derecha</p>
              <CampoPeso valor={peso} onCambio={(v) => {
                setPeso(v)
                setDerechaTocada(true)
              }} />
              <CampoCantidad medida={medida} valor={reps} onCambio={setReps} guia={repsGuia} repsMin={p.repsMin} meta={meta} />
            </div>
          </>
        ) : (
          <>
            <CampoPesoMixto partes={partes} onCambio={setPartes} />
            <CampoCantidad medida={medida} valor={reps} onCambio={setReps} guia={repsGuia} repsMin={p.repsMin} meta={meta} />
            {medida === 'REPS' && (
              <EditorDrops drops={drops} onCambio={setDrops} pesoSerie={pesoTotal} guias={ref?.drops ?? []} />
            )}
          </>
        )}
      </section>
      <div className="pie">
        <button type="button" className="boton grande" disabled={!listo} onClick={guardar}>
          Terminar serie
        </button>
      </div>
    </>
  )
}

function Descanso({
  sesion, p, n, vista, sug,
}: { sesion: SesionLocal; p: PlanEjercicio; n: number; vista: Vista; sug: Sugerencia | null }) {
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
      <Referencia p={p} n={n} vista={vista} sug={sug} titulo={`Siguiente: serie ${n}${n > planeadas(p) ? ' · adicional' : ''}`} />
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
  const ultimaIzq = hoy[hoy.length - 1]?.izquierda ?? null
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
                {e.porLado
                  ? e.comparaPorReps
                    ? `Necesitas ${cant(e.repsNecesarias)} por lado en una serie adicional.`
                    : `${textoConPesoPorLado(e.pesoReferencia ?? 0, ultimaIzq, u, original)} necesitas ${cant(e.repsNecesarias)} por lado en una serie adicional.`
                  : e.comparaPorReps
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

/** RN-51: "Con 10 kg en cada lado" o "Con 12 kg (izq.) y 10 kg (der.)". */
function textoConPesoPorLado(derKg: number, izq: LadoDto | null, u: Unidad, original: Unidad): string {
  const der = textoPeso(derKg, u, u === original)
  if (!izq || Math.abs(izq.peso - derKg) < 1e-6) return `Con ${der} en cada lado`
  return `Con ${textoPeso(izq.peso, u, u === unidadDe(izq))} (izq.) y ${der} (der.)`
}

function EditarSerie({
  serie, medida, unilateral, onCerrar,
}: { serie: SerieDto | null; medida: Medida; unilateral: boolean; onCerrar: () => void }) {
  return (
    <Hoja abierta={serie !== null} onCerrar={onCerrar} titulo={serie ? `Corregir serie ${serie.numero}` : undefined}>
      {serie && <EditarSerieForm key={serie.id} serie={serie} medida={medida} unilateral={unilateral} onCerrar={onCerrar} />}
    </Hoja>
  )
}

function EditarSerieForm({
  serie, medida, unilateral: ejercicioUnilateral, onCerrar,
}: { serie: SerieDto; medida: Medida; unilateral: boolean; onCerrar: () => void }) {
  // RN-50: una serie guardada con dos lados se corrige con dos lados, aunque el ejercicio ya no sea unilateral
  const unilateral = ejercicioUnilateral || !!serie.izquierda
  const texto = (n: number) => (medida === 'TIEMPO' ? duracionEditable(n) : String(n))
  const [partes, setPartes] = useState<ValorPeso[]>(() =>
    partesIniciales(serie.peso, unidadDe(serie), serie.izquierda ? null : serie.desglose))
  const peso = partes[0]
  const setPeso = (v: ValorPeso) => setPartes([v])
  const [reps, setReps] = useState(texto(serie.reps))
  const ladoIzq: LadoDto = serie.izquierda ?? serie
  const [pesoIzq, setPesoIzq] = useState<ValorPeso>(() => valorInicial(ladoIzq.peso, unidadDe(ladoIzq)))
  const [repsIzq, setRepsIzq] = useState(texto(ladoIzq.reps))
  const [drops, setDrops] = useState<DropForm[]>(() => (serie.drops ?? []).map(dropDesde))
  const valido = unilateral ? validar(peso, reps, medida) : validarMixto(partes, reps, medida)
  const izq = unilateral ? validar(pesoIzq, repsIzq, medida) : null
  const pesoTotal = valido ? valorInicial(valido.pesoKg, peso.unidad) : peso
  const { listos } = validarDrops(unilateral ? [] : drops, pesoTotal)
  const listo = !!valido && !!listos && (!unilateral || !!izq)
  return (
    <div className="formulario-serie">
      {unilateral ? (
        <>
          <div className="lado">
            <p className="lado-titulo">Izquierda</p>
            <CampoPeso valor={pesoIzq} onCambio={setPesoIzq} />
            <CampoCantidad medida={medida} valor={repsIzq} onCambio={setRepsIzq} guia={ladoIzq.reps} repsMin={1} />
          </div>
          <div className="lado">
            <p className="lado-titulo">Derecha</p>
            <CampoPeso valor={peso} onCambio={setPeso} />
            <CampoCantidad medida={medida} valor={reps} onCambio={setReps} guia={serie.reps} repsMin={1} />
          </div>
        </>
      ) : (
        <>
          <CampoPesoMixto partes={partes} onCambio={setPartes} />
          <CampoCantidad medida={medida} valor={reps} onCambio={setReps} guia={serie.reps} repsMin={1} />
          {medida === 'REPS' && <EditorDrops drops={drops} onCambio={setDrops} pesoSerie={pesoTotal} />}
        </>
      )}
      <button type="button" className="boton grande" disabled={!listo} onClick={() => {
        if (valido && listos) {
          if (unilateral && izq) {
            editarSerie(serie.id, valido.pesoKg, valido.reps, peso.unidad, [], { peso: izq.pesoKg, reps: izq.reps, unidad: pesoIzq.unidad })
          } else if (!unilateral) {
            editarSerie(serie.id, valido.pesoKg, valido.reps, peso.unidad, listos, null, leerPesoMixto(partes)?.desglose ?? null)
          }
        }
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
