import { useCallback, useEffect, useState } from 'react'
import { EVENTO_NO_AUTORIZADO, guardarClave, obtenerClave } from './api/cliente'
import { useConfig } from './api/config'
import { avisar, Avisos } from './componentes/Aviso'
import { Fondo, precargarFondos } from './componentes/Fondo'
import { duracionEntreno } from './dominio/formato'
import { procesar } from './estado/cola'
import { useMantenerPantalla } from './estado/pantalla'
// RN-71: aplica la unidad preferida guardada antes de pintar cualquier campo de peso
import './estado/unidadPreferida'
import { sesionActual, useSesion, type UltimaFinalizada } from './estado/sesion'
import { Ajustes } from './pantallas/Ajustes'
import { Ejercicio } from './pantallas/Ejercicio'
import { Inicio } from './pantallas/Inicio'
import { Perfil } from './pantallas/Perfil'
import { Rutina } from './pantallas/Rutina'
import { Sesion } from './pantallas/Sesion'

type Pantalla = 'inicio' | 'sesion' | 'ejercicio' | 'rutina' | 'ajustes' | 'perfil'

function pantallaInicial(): Pantalla {
  const s = sesionActual()
  if (!s) return 'inicio'
  return s.actual && s.actual.fase !== 'previa' ? 'ejercicio' : 'sesion'
}

export default function App() {
  const [pantalla, setPantalla] = useState<Pantalla>(pantallaInicial)
  const [resaltar, setResaltar] = useState<string | null>(null)
  const [pidiendoClave, setPidiendoClave] = useState(false)
  const config = useConfig()
  // RN-70: mientras haya una sesión en curso, la pantalla no se apaga (en cualquier pantalla de la app)
  useMantenerPantalla(useSesion() !== null)

  useEffect(() => {
    const oir = () => setPidiendoClave(true)
    window.addEventListener(EVENTO_NO_AUTORIZADO, oir)
    void procesar()
    const precarga = setTimeout(precargarFondos, 3000)
    return () => {
      clearTimeout(precarga)
      window.removeEventListener(EVENTO_NO_AUTORIZADO, oir)
    }
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pantalla])

  // Al deslizar, el encabezado se vuelve sólido para que no se cruce con lo que pasa por debajo
  useEffect(() => {
    const alDeslizar = () => document.documentElement.toggleAttribute('data-bajado', window.scrollY > 6)
    alDeslizar()
    window.addEventListener('scroll', alDeslizar, { passive: true })
    return () => window.removeEventListener('scroll', alDeslizar)
  }, [])

  const irLista = useCallback(() => setPantalla('sesion'), [])

  function terminada(ultima: UltimaFinalizada | null) {
    setResaltar(ultima?.fecha ?? null) // RN-35
    setPantalla('inicio')
    // RN-53: al terminar, cuánto duró el entreno
    if (ultima?.entrenoSeg != null) avisar(`Sesión guardada · ${duracionEntreno(ultima.entrenoSeg)} de entreno`)
  }

  if (pidiendoClave) {
    return <PedirClave demoUrl={config.demoUrl} onListo={() => {
      setPidiendoClave(false)
      void procesar()
    }} />
  }

  return (
    <>
      {config.demo && (
        <p className="banda-demo" role="status">Demo con datos de ejemplo · lo que registres se borra solo</p>
      )}
      {pantalla === 'inicio' && (
        <Inicio resaltar={resaltar} onEntrenar={() => setPantalla('sesion')} onIr={setPantalla} />
      )}
      {pantalla === 'sesion' && <Sesion onAbrirEjercicio={() => setPantalla('ejercicio')} onTerminada={terminada} />}
      {pantalla === 'ejercicio' && <Ejercicio onVolver={irLista} />}
      {pantalla === 'rutina' && <Rutina onVolver={() => setPantalla('inicio')} />}
      {pantalla === 'perfil' && <Perfil onVolver={() => setPantalla('inicio')} />}
      {pantalla === 'ajustes' && <Ajustes onVolver={() => setPantalla(sesionActual() ? 'sesion' : 'inicio')} />}
      <Avisos />
    </>
  )
}

function PedirClave({ onListo, demoUrl }: { onListo: () => void; demoUrl: string | null }) {
  const [clave, setClave] = useState(obtenerClave)
  return (
    <main className="pantalla">
      <Fondo foto="ladrillo" />
      <section className="tarjeta centrada clave">
        <p className="titulo-tarjeta">API key</p>
        <p className="tenue">
          El servidor pide una clave. Escribe la misma que pusiste en APP_API_KEY al desplegarlo. Solo se pide una vez.
        </p>
        <form className="formulario" onSubmit={(e) => {
          e.preventDefault()
          guardarClave(clave)
          onListo()
        }}>
          <input value={clave} onChange={(e) => setClave(e.target.value)} autoCapitalize="none" autoCorrect="off"
            spellCheck={false} type="password" aria-label="API key" autoFocus />
          <button type="submit" className="boton grande" disabled={!clave.trim()}>
            Entrar
          </button>
        </form>
        {demoUrl && (
          <div className="clave-demo">
            <p className="tenue">¿Solo quieres verla? Prueba la demo con datos de ejemplo, sin clave.</p>
            <a className="boton grande secundario" href={demoUrl}>Probar la demo</a>
          </div>
        )}
      </section>
    </main>
  )
}
