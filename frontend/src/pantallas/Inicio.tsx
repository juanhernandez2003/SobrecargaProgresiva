import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, ErrorApi } from '../api/cliente'
import type { DiaCalendario, DiaCiclo, InicioDto, ResumenSesion } from '../api/tipos'
import { Calendario } from '../componentes/Calendario'
import { avisar } from '../componentes/Aviso'
import { EstadoSync } from '../componentes/EstadoSync'
import { Fondo } from '../componentes/Fondo'
import { Hoja } from '../componentes/Hoja'
import { Icono } from '../componentes/Icono'
import { LiberarEspacio } from '../componentes/LiberarEspacio'
import { Recordatorios } from '../componentes/Recordatorios'
import { TiraPeso } from '../componentes/TiraPeso'
import { VistaGeneral } from '../componentes/VistaGeneral'
import { ResumenSesionVista } from '../componentes/ResumenSesionVista'
import { colorDia, colorDiaTexto, fechaCorta, num } from '../dominio/formato'
import { cargarAlmacenamiento, UMBRAL_AVISO, useAlmacenamiento } from '../estado/fotos'
import { usePesosCorporales } from '../estado/pesoCorporal'
import { pendientes } from '../estado/cola'
import {
  calendarioCacheado, cargarCalendario, cargarInicio, cargarPlanes, inicioCacheado, planesParaEmpezar,
} from '../estado/datos'
import {
  iniciarSesion, olvidarUltimaFinalizada, restaurarSesion, ultimaFinalizada, useSesion,
} from '../estado/sesion'

export function Inicio({
  resaltar, onEntrenar, onIr,
}: {
  resaltar: string | null
  onEntrenar: () => void
  onIr: (p: 'rutina' | 'ajustes' | 'perfil') => void
}) {
  const sesion = useSesion()
  const pesos = usePesosCorporales()
  const almacenamiento = useAlmacenamiento()
  const [liberando, setLiberando] = useState(false)
  const [inicio, setInicio] = useState<InicioDto | null>(inicioCacheado)
  const [cargando, setCargando] = useState(false)
  const [errorRed, setErrorRed] = useState<string | null>(null)
  const [diaElegidoId, setDiaElegidoId] = useState<string | null>(null)
  const [eligiendo, setEligiendo] = useState(false)
  const [preparando, setPreparando] = useState(false)

  const ahora = new Date()
  const [anio, setAnio] = useState(ahora.getFullYear())
  const [mes, setMes] = useState(ahora.getMonth())
  const [delMes, setDelMes] = useState<DiaCalendario[]>(() => calendarioCacheado(ahora.getFullYear(), ahora.getMonth()) ?? [])
  const [resumen, setResumen] = useState<ResumenSesion | null>(null)
  const [abriendoResumen, setAbriendoResumen] = useState(false)

  const refrescar = useCallback(async () => {
    setCargando(true)
    try {
      const datos = await cargarInicio()
      setInicio(datos)
      setErrorRed(null)
      if (pendientes() === 0) olvidarUltimaFinalizada()
      void cargarPlanes().catch(() => undefined) // RN-37: deja los planes listos para entrenar sin red
      void cargarAlmacenamiento().catch(() => undefined) // RN-61
    } catch (e) {
      if (e instanceof ErrorApi && e.status === 401) return
      setErrorRed(e instanceof Error ? e.message : 'Sin conexión')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void refrescar()
  }, [refrescar])

  useEffect(() => {
    setDelMes(calendarioCacheado(anio, mes) ?? [])
    cargarCalendario(anio, mes).then(setDelMes).catch(() => undefined)
  }, [anio, mes, inicio])

  const dias = inicio?.dias ?? []
  const ultima = ultimaFinalizada()

  // RN-07: si la última sesión aún no se sincroniza, el sugerido se calcula aquí.
  const sugeridoId = useMemo(() => {
    if (ultima && dias.length > 0) {
      const i = dias.findIndex((d) => d.id === ultima.diaRutinaId)
      if (i >= 0) return dias[(i + 1) % dias.length].id
    }
    return inicio?.diaSugeridoId ?? dias[0]?.id ?? null
  }, [ultima, dias, inicio])

  const dia: DiaCiclo | undefined = dias.find((d) => d.id === (diaElegidoId ?? sugeridoId))

  const sesionesMes = useMemo(() => {
    const lista = [...delMes]
    if (ultima && !lista.some((s) => s.sesionId === ultima.sesionId)) {
      const [a, m] = ultima.fecha.split('-').map(Number)
      if (a === anio && m - 1 === mes) {
        lista.push({ fecha: ultima.fecha, sesionId: ultima.sesionId, diaRutinaId: ultima.diaRutinaId, diaNombre: ultima.diaNombre })
      }
    }
    return lista
  }, [delMes, ultima, anio, mes])

  const primeraFecha = inicio?.primeraFecha ?? ultima?.fecha ?? null

  // RN-54: el calendario marca con un punto los días con peso; el valor va en la franja de abajo
  const diasConPeso = useMemo(() => new Set(pesos.map((p) => p.fecha)), [pesos])
  const extraVista = useMemo(() => (ultima
    ? [{ fecha: ultima.fecha, sesionId: ultima.sesionId, diaRutinaId: ultima.diaRutinaId, diaNombre: ultima.diaNombre }]
    : []), [ultima])
  const activaServidor = !sesion && inicio?.sesionActiva ? inicio.sesionActiva : null

  async function empezar() {
    if (sesion) return onEntrenar()
    setPreparando(true)
    try {
      const planes = await planesParaEmpezar()
      if (activaServidor) {
        // RN-09: hay una sesión en curso en el servidor (p. ej. se borró el almacenamiento del teléfono)
        const d = dias.find((x) => x.id === activaServidor.diaRutinaId)
        const plan = planes?.find((p) => p.diaRutinaId === activaServidor.diaRutinaId)?.ejercicios
        if (!d || !plan) return avisar('No se pudo recuperar la sesión en curso')
        restaurarSesion(activaServidor, d, plan)
        return onEntrenar()
      }
      if (!dia) return
      const plan = planes?.find((p) => p.diaRutinaId === dia.id)?.ejercicios
      if (!plan) return avisar('Sin conexión y sin datos guardados de este día')
      if (plan.length === 0) return avisar('Este día no tiene ejercicios. Agrégalos en Rutina.')
      iniciarSesion(dia, plan)
      onEntrenar()
    } finally {
      setPreparando(false)
    }
  }

  async function usarPlantilla() {
    try {
      await api.post('/api/rutina/plantilla')
      await refrescar()
      avisar('Plantilla creada. Ajusta pesos y ejercicios en Rutina.')
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'No se pudo crear la plantilla')
    }
  }

  async function abrirResumen(d: DiaCalendario) {
    setAbriendoResumen(true)
    try {
      setResumen(await api.get<ResumenSesion>(`/api/sesiones/${d.sesionId}`))
    } catch {
      avisar('Ese resumen aún no está disponible (sin conexión o sin sincronizar)')
    } finally {
      setAbriendoResumen(false)
    }
  }

  function moverMes(delta: number) {
    const f = new Date(anio, mes + delta, 1)
    setAnio(f.getFullYear())
    setMes(f.getMonth())
  }

  const hayRutina = dias.length > 0
  const textoBoton = sesion || activaServidor ? 'Continuar sesión' : 'Iniciar'
  const diaSesion = sesion ? `Día ${sesion.diaPosicion}: ${sesion.diaNombre}` : null

  return (
    <main className="pantalla inicio">
      <Fondo foto="pesa" />
      <header className="barra">
        <span className="marca">Sobrecarga</span>
        <div className="barra-acciones">
          <button type="button" className="boton-icono" onClick={() => onIr('perfil')} aria-label="Perfil">
            <Icono nombre="biceps" />
          </button>
          <button type="button" className="boton-icono" onClick={() => onIr('rutina')} aria-label="Rutina">
            <Icono nombre="rutina" />
          </button>
          <button type="button" className="boton-icono" onClick={() => onIr('ajustes')} aria-label="Ajustes">
            <Icono nombre="ajustes" />
          </button>
        </div>
      </header>

      <EstadoSync />

      {/* RN-61: aviso al 95 % */}
      {almacenamiento && almacenamiento.porcentaje >= UMBRAL_AVISO && (
        <section className="tarjeta aviso-espacio">
          <p className="titulo-tarjeta">Almacenamiento casi lleno ({num(almacenamiento.porcentaje)} %)</p>
          <p className="tenue">Guarda en tu teléfono las fotos que no necesites en la app y bórralas para liberar espacio.</p>
          <button type="button" className="boton ancho" onClick={() => setLiberando(true)}>Liberar espacio</button>
        </section>
      )}

      {!inicio && cargando && (
        <section className="tarjeta centrada">
          <p className="titulo-tarjeta">Conectando con el servidor…</p>
          <p className="tenue">Si el servidor estaba dormido puede tardar hasta un minuto la primera vez.</p>
        </section>
      )}

      {!inicio && !cargando && errorRed && (
        <section className="tarjeta centrada">
          <p className="titulo-tarjeta">No hay conexión con el servidor</p>
          <p className="tenue">{errorRed}</p>
          <button type="button" className="boton secundario" onClick={() => void refrescar()}>
            Reintentar
          </button>
        </section>
      )}

      {inicio && !hayRutina && !sesion && (
        <section className="tarjeta centrada">
          <p className="titulo-tarjeta">Aún no tienes rutina</p>
          <p className="tenue">Crea tus días (Push, Pull, Legs…) y sus ejercicios, o parte de una plantilla.</p>
          <button type="button" className="boton" onClick={() => void usarPlantilla()}>
            Usar plantilla Push/Pull/Legs
          </button>
          <button type="button" className="boton secundario" onClick={() => onIr('rutina')}>
            Configurar a mano
          </button>
        </section>
      )}

      {(hayRutina || sesion) && (
        <section className="hoy">
          <p className="hoy-saludo">{sesion ? 'Sesión en curso' : 'Hoy tenemos'}</p>
          <h1 className="hoy-dia">
            {diaSesion ?? (dia ? (
              <>
                Día {dia.posicion}: <span style={{ color: colorDiaTexto(dia.nombre) }}>{dia.nombre}</span>
              </>
            ) : '–')}
          </h1>
          {!sesion && !activaServidor && dias.length > 1 && (
            <button type="button" className="enlace" onClick={() => setEligiendo(true)}>
              Cambiar día
            </button>
          )}
          <button type="button" className="boton grande" disabled={preparando} onClick={() => void empezar()}>
            {preparando ? 'Preparando…' : textoBoton}
          </button>
        </section>
      )}

      <Calendario
        anio={anio}
        mes={mes}
        sesiones={sesionesMes}
        primeraFecha={primeraFecha}
        resaltar={resaltar}
        onMes={moverMes}
        onTocar={(d) => void abrirResumen(d)}
        diasConPeso={diasConPeso}
        pie={<TiraPeso pesos={pesos} anio={anio} mes={mes} onAbrir={() => onIr('perfil')} />}
      />
      {abriendoResumen && <p className="tenue centrado">Cargando resumen…</p>}

      {hayRutina && <VistaGeneral extra={extraVista} version={inicio} />}

      {/* RN-58 */}
      <Recordatorios haySesion={!!sesion} />
      <LiberarEspacio abierta={liberando} onCerrar={() => setLiberando(false)} />

      <Hoja abierta={eligiendo} onCerrar={() => setEligiendo(false)} titulo="¿Qué día toca?">
        <div className="lista-opciones">
          {dias.map((d) => (
            <button
              key={d.id}
              type="button"
              className={`opcion ${d.id === dia?.id ? 'activa' : ''}`}
              onClick={() => {
                setDiaElegidoId(d.id)
                setEligiendo(false)
              }}
            >
              <span className="punto" style={{ background: colorDia(d.nombre) }} />
              Día {d.posicion}: {d.nombre}
              {d.id === sugeridoId && <span className="tenue pequeno"><span className="sr-only">, </span>Sugerido</span>}
            </button>
          ))}
        </div>
      </Hoja>

      <Hoja abierta={resumen !== null} onCerrar={() => setResumen(null)} titulo={resumen ? `${resumen.diaNombre} · ${fechaCorta(resumen.fecha)}` : undefined}>
        {resumen && <ResumenSesionVista resumen={resumen} />}
      </Hoja>
    </main>
  )
}
