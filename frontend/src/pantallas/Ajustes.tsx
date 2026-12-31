import { cambiarUnidadPreferida, useUnidadPreferida } from '../estado/unidadPreferida'
import { cambiarMantenerPantalla, useMantenerPantallaActivado, wakeLockDisponible } from '../estado/pantalla'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { api, guardarClave, obtenerClave } from '../api/cliente'
import { avisar } from '../componentes/Aviso'
import { Fondo } from '../componentes/Fondo'
import { Hoja } from '../componentes/Hoja'
import { Icono } from '../componentes/Icono'
import type { Frecuencia } from '../api/tipos'
import { hoyIso } from '../dominio/formato'
import { NOMBRE_DIA, NOMBRE_FRECUENCIA } from '../dominio/recordatorios'
import { cargarPerfil, guardarPerfil, usePerfil } from '../estado/perfil'
import { errores, limpiarErrores, pendientes, procesar, suscribirCola } from '../estado/cola'
import { descartarSesion, useSesion } from '../estado/sesion'

export function Ajustes({ onVolver }: { onVolver: () => void }) {
  const sesion = useSesion()
  const n = useSyncExternalStore(suscribirCola, pendientes)
  useSyncExternalStore(suscribirCola, () => errores().length)
  const lista = errores()
  const [clave, setClave] = useState(obtenerClave)
  const [importando, setImportando] = useState<unknown | null>(null)
  const [descartando, setDescartando] = useState(false)
  const archivo = useRef<HTMLInputElement>(null)

  async function exportar() {
    try {
      const datos = await api.get<unknown>('/api/respaldo', 30000)
      const nombre = `sobrecarga-${hoyIso()}.json`
      const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' })
      const file = new File([blob], nombre, { type: 'application/json' })
      // En el iPhone la hoja de compartir permite guardarlo en Archivos o enviarlo.
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: nombre })
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = nombre
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 5000)
      }
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return
      avisar(e instanceof Error ? e.message : 'No se pudo exportar')
    }
  }

  async function leerArchivo(f: File) {
    try {
      setImportando(JSON.parse(await f.text()))
    } catch {
      avisar('Ese archivo no es un respaldo válido')
    }
  }

  async function confirmarImportacion() {
    try {
      await api.post('/api/respaldo?confirmar=true', importando)
      avisar('Respaldo importado')
      setImportando(null)
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'No se pudo importar')
    }
  }

  return (
    <main className="pantalla">
      <Fondo foto="ladrillo" />
      <header className="barra">
        <button type="button" className="boton-icono" onClick={onVolver} aria-label="Volver al inicio">
          <Icono nombre="atras" />
        </button>
        <div className="barra-centro">
          <h1 className="barra-titulo">Ajustes</h1>
        </div>
        <span className="barra-hueco" />
      </header>

      <UnidadPreferida />

      <Recordatorios />

      <PantallaEncendida />

      <section className="tarjeta">
        <h2 className="titulo-seccion">Sincronización</h2>
        <p>{n === 0 ? 'Todo está sincronizado.' : `${n} ${n === 1 ? 'cambio pendiente' : 'cambios pendientes'} de enviar.`}</p>
        {n > 0 && (
          <button type="button" className="boton secundario" onClick={() => void procesar()}>
            Sincronizar ahora
          </button>
        )}
        {lista.length > 0 && (
          <>
            <p className="tenue pequeno">Cambios que el servidor rechazó (RN-36):</p>
            <ul className="lista-errores">
              {lista.map((e, i) => (
                <li key={i}>
                  <b>{e.descripcion}</b> — {e.mensaje}
                </li>
              ))}
            </ul>
            <button type="button" className="enlace" onClick={limpiarErrores}>
              Limpiar lista
            </button>
          </>
        )}
      </section>

      <section className="tarjeta">
        <h2 className="titulo-seccion">Respaldo</h2>
        <p className="tenue">Exporta todo tu historial a un archivo JSON. Importar reemplaza todo lo que hay.</p>
        <div className="botones-fila">
          <button type="button" className="boton secundario" onClick={() => void exportar()}>
            Exportar
          </button>
          <button type="button" className="boton secundario" onClick={() => archivo.current?.click()}>
            Importar
          </button>
        </div>
        <input ref={archivo} type="file" accept="application/json,.json" hidden onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void leerArchivo(f)
          e.target.value = ''
        }} />
      </section>

      <section className="tarjeta">
        <h2 className="titulo-seccion">API key</h2>
        <form className="formulario" onSubmit={(e) => {
          e.preventDefault()
          guardarClave(clave)
          avisar('API key guardada')
          void procesar()
        }}>
          <label className="campo">
            <span>La misma que configuraste en el servidor (APP_API_KEY)</span>
            <input value={clave} onChange={(e) => setClave(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} type="password" />
          </label>
          <button type="submit" className="boton secundario">
            Guardar
          </button>
        </form>
      </section>

      {sesion && (
        <section className="tarjeta">
          <h2 className="titulo-seccion">Sesión en curso</h2>
          <p className="tenue">Borra la sesión de hoy y todas sus series.</p>
          <button type="button" className="boton peligro-texto" onClick={() => setDescartando(true)}>
            Descartar sesión
          </button>
        </section>
      )}

      <Hoja abierta={importando !== null} onCerrar={() => setImportando(null)} centrada titulo="¿Importar respaldo?">
        <p className="dialogo-texto">Se reemplazará TODO lo que hay en el servidor por el contenido del archivo.</p>
        <div className="dialogo-acciones">
          <button type="button" className="boton secundario" onClick={() => setImportando(null)}>
            Cancelar
          </button>
          <button type="button" className="boton peligro" onClick={() => void confirmarImportacion()}>
            Reemplazar todo
          </button>
        </div>
      </Hoja>

      <Hoja abierta={descartando} onCerrar={() => setDescartando(false)} centrada titulo="¿Descartar la sesión?">
        <p className="dialogo-texto">Se borrarán todas las series de hoy. No se puede deshacer.</p>
        <div className="dialogo-acciones">
          <button type="button" className="boton secundario" onClick={() => setDescartando(false)}>
            Cancelar
          </button>
          <button type="button" className="boton peligro" onClick={() => {
            descartarSesion()
            setDescartando(false)
            onVolver()
          }}>
            Descartar
          </button>
        </div>
      </Hoja>
    </main>
  )
}

/** RN-58: cada cuánto y qué día recordar el peso corporal y las fotos de progreso. */
function Recordatorios() {
  const perfil = usePerfil()
  useEffect(() => {
    void cargarPerfil().catch(() => undefined)
  }, [])
  const fila = (titulo: string, frecuencia: Frecuencia, dia: number, cambiar: (f: Frecuencia, d: number) => void) => (
    <div className="recordatorio-fila">
      <span className="recordatorio-nombre">{titulo}</span>
      <div className="recordatorio-opciones selector-vista">
        <select value={frecuencia} aria-label={`Frecuencia: ${titulo}`} onChange={(e) => cambiar(e.target.value as Frecuencia, dia)}>
          {(Object.keys(NOMBRE_FRECUENCIA) as Frecuencia[]).map((f) => <option key={f} value={f}>{NOMBRE_FRECUENCIA[f]}</option>)}
        </select>
        {frecuencia !== 'NUNCA' && (
          <select value={dia} aria-label={`Día: ${titulo}`} onChange={(e) => cambiar(frecuencia, Number(e.target.value))}>
            {[7, 1, 2, 3, 4, 5, 6].map((d) => <option key={d} value={d}>{NOMBRE_DIA[d]}</option>)}
          </select>
        )}
      </div>
    </div>
  )
  return (
    <section className="tarjeta">
      <h2 className="titulo-seccion">Recordatorios</h2>
      <p className="tenue pequeno">
        Aparecen al abrir la app el día elegido. Si ese día no la abres, aparecen la próxima vez; "Ahora no" los deja
        para el siguiente.
      </p>
      {fila('Peso corporal', perfil.recordatorioPeso, perfil.diaPeso, (f, d) => guardarPerfil({ recordatorioPeso: f, diaPeso: d }))}
      {fila('Fotos de progreso', perfil.recordatorioFotos, perfil.diaFotos, (f, d) => guardarPerfil({ recordatorioFotos: f, diaFotos: d }))}
    </section>
  )
}

/** RN-71 */
function UnidadPreferida() {
  const unidad = useUnidadPreferida()
  return (
    <section className="tarjeta">
      <h2 className="titulo-seccion">Unidad de peso</h2>
      <div className="segmento" role="radiogroup" aria-label="Unidad preferida" data-valor={unidad}>
        <span className="segmento-pulgar" aria-hidden />
        {(['LB', 'KG'] as const).map((u) => (
          <button key={u} type="button" role="radio" aria-checked={unidad === u} className={unidad === u ? 'activa' : ''}
            onClick={() => cambiarUnidadPreferida(u)}>
            {u === 'LB' ? 'Libras (lb)' : 'Kilos (kg)'}
          </button>
        ))}
      </div>
      <p className="tenue pequeno">
        Todo peso que vayas a escribir arranca en {unidad === 'LB' ? 'libras' : 'kilos'}; en cada campo lo puedes cambiar con
        el deslizador kg | lb. Los pesos sumados en kg y lb se muestran como un total en esta unidad.
      </p>
    </section>
  )
}

/** RN-70 */
function PantallaEncendida() {
  const activado = useMantenerPantallaActivado()
  return (
    <section className="tarjeta">
      <h2 className="titulo-seccion">Pantalla</h2>
      <label className="interruptor">
        <span className="interruptor-texto">
          <span>Mantener encendida durante la sesión</span>
          <span className="tenue pequeno">
            {wakeLockDisponible()
              ? 'El iPhone no se bloquea entre series mientras haya una sesión en curso.'
              : 'Este navegador no lo permite. En el iPhone necesitas iOS 18.4 o más reciente.'}
          </span>
        </span>
        <input type="checkbox" role="switch" checked={activado} onChange={(e) => cambiarMantenerPantalla(e.target.checked)} />
        <span className="interruptor-pista" aria-hidden />
      </label>
    </section>
  )
}
