import { useEffect, useState } from 'react'
import { api } from '../api/cliente'
import type { DiaDto, EjercicioCatalogo, EjercicioDiaDto, EjercicioDiaRequest, Medida, RutinaDto } from '../api/tipos'
import { avisar } from '../componentes/Aviso'
import { Fondo } from '../componentes/Fondo'
import { Hoja } from '../componentes/Hoja'
import { Icono } from '../componentes/Icono'
import { CampoPeso, pesoEnKg, valorInicial, type ValorPeso } from '../componentes/CampoPeso'
import { unidadPreferida } from '../dominio/preferencia'
import { colorDia, duracionEditable, leerDuracion, leerNumero, textoObjetivo, textoPeso } from '../dominio/formato'
import { guardarRutina, rutinaCacheada } from '../estado/datos'

type Formulario =
  | { tipo: 'dia'; dia?: DiaDto }
  | { tipo: 'ejercicio'; diaId: string; ejercicio?: EjercicioDiaDto }
  | { tipo: 'borrarDia'; dia: DiaDto }

/** Configuración de la rutina (RN-01 a RN-06). Necesita conexión: cada cambio va directo al servidor. */
export function Rutina({ onVolver }: { onVolver: () => void }) {
  const [rutina, setRutina] = useState<RutinaDto | null>(rutinaCacheada)
  const [catalogo, setCatalogo] = useState<EjercicioCatalogo[]>([])
  const [formulario, setFormulario] = useState<Formulario | null>(null)
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    api.get<RutinaDto>('/api/rutina').then((r) => setRutina(guardarRutina(r))).catch(() => avisar('Sin conexión: la rutina solo se puede editar en línea'))
    api.get<EjercicioCatalogo[]>('/api/ejercicios').then(setCatalogo).catch(() => undefined)
  }, [])

  async function ejecutar(accion: () => Promise<RutinaDto>, ok?: string) {
    setOcupado(true)
    try {
      setRutina(guardarRutina(await accion()))
      if (ok) avisar(ok)
      setFormulario(null)
      api.get<EjercicioCatalogo[]>('/api/ejercicios').then(setCatalogo).catch(() => undefined)
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'No se pudo guardar')
    } finally {
      setOcupado(false)
    }
  }

  function moverDia(i: number, d: -1 | 1) {
    if (!rutina) return
    const ids = rutina.dias.map((x) => x.id)
    const j = i + d
    if (j < 0 || j >= ids.length) return
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    void ejecutar(() => api.put('/api/rutina/dias/orden', { ids }))
  }

  function moverEjercicio(dia: DiaDto, i: number, d: -1 | 1) {
    const ids = dia.ejercicios.map((x) => x.id)
    const j = i + d
    if (j < 0 || j >= ids.length) return
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    void ejecutar(() => api.put(`/api/rutina/dias/${dia.id}/ejercicios/orden`, { ids }))
  }

  return (
    <main className="pantalla">
      <Fondo foto="mancuernas" />
      <header className="barra">
        <button type="button" className="boton-icono" onClick={onVolver} aria-label="Volver al inicio">
          <Icono nombre="atras" />
        </button>
        <div className="barra-centro">
          <h1 className="barra-titulo">Rutina</h1>
          <p className="barra-sub">Días con igual nombre van juntos</p>
        </div>
        <span className="barra-hueco" />
      </header>

      {rutina && rutina.dias.length === 0 && (
        <section className="tarjeta centrada">
          <p className="titulo-tarjeta">Tu rutina está vacía</p>
          <button type="button" className="boton" disabled={ocupado}
            onClick={() => void ejecutar(() => api.post('/api/rutina/plantilla'), 'Plantilla creada')}>
            Usar plantilla Push/Pull/Legs
          </button>
        </section>
      )}

      {rutina?.dias.map((dia, i) => (
        <section key={dia.id} className="tarjeta dia-rutina">
          <div className="fila-entre">
            <button type="button" className="dia-nombre" onClick={() => setFormulario({ tipo: 'dia', dia })}>
              <span className="punto" style={{ background: colorDia(dia.nombre) }} />
              Día {dia.posicion}: {dia.nombre}
              <Icono nombre="lapiz" tam={14} />
            </button>
            <div className="acciones-fila">
              <button type="button" className="boton-icono pequeno" disabled={i === 0 || ocupado} onClick={() => moverDia(i, -1)} aria-label="Subir día">
                <Icono nombre="arriba" tam={18} />
              </button>
              <button type="button" className="boton-icono pequeno" disabled={i === rutina.dias.length - 1 || ocupado} onClick={() => moverDia(i, 1)} aria-label="Bajar día">
                <Icono nombre="abajo" tam={18} />
              </button>
              <button type="button" className="boton-icono pequeno" onClick={() => setFormulario({ tipo: 'borrarDia', dia })} aria-label="Eliminar día">
                <Icono nombre="basura" tam={18} />
              </button>
            </div>
          </div>

          <ul className="lista-config">
            {dia.ejercicios.map((e, j) => (
              <li key={e.id} className="fila-config">
                <button type="button" className="fila-config-texto" onClick={() => setFormulario({ tipo: 'ejercicio', diaId: dia.id, ejercicio: e })}>
                  <span>{e.nombre}</span>
                  <span className="tenue pequeno">
                    {e.seriesObjetivo} × {textoObjetivo(e.repsMin, e.repsMax, e.medida ?? 'REPS')}
                    {e.pesoBase > 0 ? ` · ${textoPeso(e.pesoBase, e.unidad ?? 'KG', true)}` : ` · ${(e.unidad ?? 'KG') === 'LB' ? 'lb' : 'kg'}`}
                    {e.unilateral ? ' · unilateral' : ''}
                  </span>
                </button>
                <div className="acciones-fila">
                  <button type="button" className="boton-icono pequeno" disabled={j === 0 || ocupado} onClick={() => moverEjercicio(dia, j, -1)} aria-label="Subir ejercicio">
                    <Icono nombre="arriba" tam={16} />
                  </button>
                  <button type="button" className="boton-icono pequeno" disabled={j === dia.ejercicios.length - 1 || ocupado} onClick={() => moverEjercicio(dia, j, 1)} aria-label="Bajar ejercicio">
                    <Icono nombre="abajo" tam={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" className="enlace" onClick={() => setFormulario({ tipo: 'ejercicio', diaId: dia.id })}>
            + Agregar ejercicio
          </button>
        </section>
      ))}

      {rutina && (
        <div className="pie">
          <button type="button" className="boton grande secundario" onClick={() => setFormulario({ tipo: 'dia' })}>
            + Agregar día
          </button>
        </div>
      )}

      <Hoja abierta={formulario?.tipo === 'dia'} onCerrar={() => setFormulario(null)}
        titulo={formulario?.tipo === 'dia' && formulario.dia ? 'Renombrar día' : 'Nuevo día'}>
        {formulario?.tipo === 'dia' && (
          <FormDia
            inicial={formulario.dia?.nombre ?? ''}
            ocupado={ocupado}
            onGuardar={(nombre) =>
              void ejecutar(() =>
                formulario.dia
                  ? api.put(`/api/rutina/dias/${formulario.dia.id}`, { nombre })
                  : api.post('/api/rutina/dias', { nombre }),
              )
            }
          />
        )}
      </Hoja>

      <Hoja abierta={formulario?.tipo === 'ejercicio'} onCerrar={() => setFormulario(null)}
        titulo={formulario?.tipo === 'ejercicio' && formulario.ejercicio ? 'Editar ejercicio' : 'Agregar ejercicio'}>
        {formulario?.tipo === 'ejercicio' && (
          <FormEjercicio
            inicial={formulario.ejercicio}
            catalogo={catalogo}
            ocupado={ocupado}
            onGuardar={(req) =>
              void ejecutar(() =>
                formulario.ejercicio
                  ? api.put(`/api/rutina/ejercicios/${formulario.ejercicio.id}`, req)
                  : api.post(`/api/rutina/dias/${formulario.diaId}/ejercicios`, req),
              )
            }
            onQuitar={
              formulario.ejercicio
                ? () => void ejecutar(() => api.del(`/api/rutina/ejercicios/${formulario.ejercicio!.id}`), 'Ejercicio quitado del día (su historial se conserva)')
                : undefined
            }
          />
        )}
      </Hoja>

      <Hoja abierta={formulario?.tipo === 'borrarDia'} onCerrar={() => setFormulario(null)} centrada titulo="¿Eliminar este día?">
        {formulario?.tipo === 'borrarDia' && (
          <>
            <p className="dialogo-texto">
              Si «{formulario.dia.nombre}» ya tiene sesiones, se archivará: sale del ciclo pero su historial sigue en el
              calendario. Si no tiene, se borra.
            </p>
            <div className="dialogo-acciones">
              <button type="button" className="boton secundario" onClick={() => setFormulario(null)}>
                Cancelar
              </button>
              <button type="button" className="boton peligro" disabled={ocupado} onClick={() =>
                void ejecutar(async () => {
                  const r = await api.del<{ archivado: boolean; rutina: RutinaDto }>(`/api/rutina/dias/${formulario.dia.id}`)
                  avisar(r.archivado ? 'Día archivado' : 'Día eliminado')
                  return r.rutina
                })
              }>
                Eliminar
              </button>
            </div>
          </>
        )}
      </Hoja>
    </main>
  )
}

function FormDia({ inicial, ocupado, onGuardar }: { inicial: string; ocupado: boolean; onGuardar: (nombre: string) => void }) {
  const [nombre, setNombre] = useState(inicial)
  return (
    <form className="formulario" onSubmit={(e) => {
      e.preventDefault()
      if (nombre.trim()) onGuardar(nombre.trim())
    }}>
      <label className="campo">
        <span>Nombre (es lo que verás en el calendario)</span>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Push, Pull, Legs…" maxLength={40} enterKeyHint="done" autoFocus />
      </label>
      <button type="submit" className="boton grande" disabled={!nombre.trim() || ocupado}>
        Guardar
      </button>
    </form>
  )
}

function FormEjercicio({
  inicial, catalogo, ocupado, onGuardar, onQuitar,
}: {
  inicial?: EjercicioDiaDto
  catalogo: EjercicioCatalogo[]
  ocupado: boolean
  onGuardar: (req: EjercicioDiaRequest) => void
  onQuitar?: () => void
}) {
  const medidaInicial: Medida = inicial?.medida ?? 'REPS'
  const editable = (n: number | undefined, def: string) =>
    n === undefined ? def : medidaInicial === 'TIEMPO' ? duracionEditable(n) : String(n)
  const [nombre, setNombre] = useState(inicial?.nombre ?? '')
  const [series, setSeries] = useState(String(inicial?.seriesObjetivo ?? 3))
  // RN-44: formato del ejercicio
  const [medida, setMedida] = useState<Medida>(medidaInicial)
  // RN-50: izquierda y derecha por separado
  const [unilateral, setUnilateral] = useState(!!inicial?.unilateral)
  const [repsMin, setRepsMin] = useState(editable(inicial?.repsMin, '8'))
  const [repsMax, setRepsMax] = useState(editable(inicial?.repsMax, '12'))
  // RN-02: unidad preferida del ejercicio; libras por defecto, que es como vienen los implementos del gym
  const [peso, setPeso] = useState<ValorPeso>(() => valorInicial(inicial?.pesoBase ?? 0, inicial?.unidad ?? unidadPreferida()))

  const tiempo = medida === 'TIEMPO'
  const leer = tiempo ? leerDuracion : leerNumero
  const s = leerNumero(series)
  const rmin = leer(repsMin)
  const rmax = leer(repsMax)
  const p = pesoEnKg(peso)
  const maxObjetivo = tiempo ? 36_000 : 100
  // RN-02 y RN-45
  const error =
    !nombre.trim() ? 'Escribe un nombre'
      : s === null || !Number.isInteger(s) || s < 1 || s > 10 ? 'Series entre 1 y 10'
        : rmin === null || rmax === null || !Number.isInteger(rmin) || !Number.isInteger(rmax) || rmin < 1 || rmax > maxObjetivo
          ? (tiempo ? 'Tiempo entre 1 s y 10 h (escribe 45 o 1:30)' : 'Reps entre 1 y 100')
          : rmin > rmax ? (tiempo ? 'El tiempo mínimo no puede superar al máximo' : 'El mínimo de reps no puede superar al máximo')
            : p === null ? 'Peso base entre 0 y 1000 kg (2204 lb)'
              : null

  function cambiarMedida(m: Medida) {
    if (m === medida) return
    setMedida(m)
    // Valores de partida razonables para cada formato
    setRepsMin(m === 'TIEMPO' ? '30' : '8')
    setRepsMax(m === 'TIEMPO' ? '1:00' : '12')
  }

  return (
    <form className="formulario" onSubmit={(e) => {
      e.preventDefault()
      if (!error) onGuardar({ nombre: nombre.trim(), seriesObjetivo: s!, repsMin: rmin!, repsMax: rmax!, pesoBase: p!, unidad: peso.unidad, medida, unilateral })
    }}>
      <label className="campo">
        <span>Ejercicio</span>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} list="catalogo-ejercicios" placeholder="Press de banca" maxLength={60} autoCapitalize="sentences" />
        <datalist id="catalogo-ejercicios">
          {catalogo.map((c) => (
            <option key={c.id} value={c.nombre} />
          ))}
        </datalist>
      </label>
      {inicial && <p className="tenue pequeno">Cambiar el nombre o el formato lo cambia en todos los días y en el historial.</p>}

      <div className="campo">
        <span>Formato</span>
        <div className="segmento" role="radiogroup" aria-label="Formato del ejercicio" data-valor={medida}>
          <span className="segmento-pulgar" aria-hidden />
          <button type="button" role="radio" aria-checked={!tiempo} className={!tiempo ? 'activa' : ''} onClick={() => cambiarMedida('REPS')}>
            Repeticiones
          </button>
          <button type="button" role="radio" aria-checked={tiempo} className={tiempo ? 'activa' : ''} onClick={() => cambiarMedida('TIEMPO')}>
            Tiempo
          </button>
        </div>
      </div>

      <label className="interruptor">
        <span className="interruptor-texto">
          <span>Unilateral</span>
          <span className="tenue pequeno">Registra izquierda y derecha por separado, con su peso y {tiempo ? 'tiempo' : 'reps'}.</span>
        </span>
        <input type="checkbox" role="switch" checked={unilateral} onChange={(e) => setUnilateral(e.target.checked)} />
        <span className="interruptor-pista" aria-hidden />
      </label>

      <div className="campos-fila">
        <label className="campo">
          <span>Series</span>
          <input value={series} onChange={(e) => setSeries(e.target.value)} inputMode="numeric" />
        </label>
        <label className="campo">
          <span>{tiempo ? 'Tiempo mín.' : 'Reps mín.'}</span>
          <input value={repsMin} onChange={(e) => setRepsMin(e.target.value)} inputMode={tiempo ? 'decimal' : 'numeric'} placeholder={tiempo ? '0:30' : ''} />
        </label>
        <label className="campo">
          <span>{tiempo ? 'Tiempo máx.' : 'Reps máx.'}</span>
          <input value={repsMax} onChange={(e) => setRepsMax(e.target.value)} inputMode={tiempo ? 'decimal' : 'numeric'} placeholder={tiempo ? '1:00' : ''} />
        </label>
      </div>
      {tiempo && (
        <p className="tenue pequeno">
          Escribe segundos (45) o minutos con coma o dos puntos (1,30 o 1:30). Sirve para plancha, cardio o cualquier
          ejercicio que se mida por tiempo.
        </p>
      )}
      <CampoPeso valor={peso} onCambio={setPeso} etiqueta="Peso base" />
      <p className="tenue pequeno">
        Con el que empiezas la primera vez (0 = {tiempo ? 'sin peso' : 'peso corporal'}). La unidad elegida es la que el
        ejercicio propone al registrar.
      </p>
      <p className="tenue pequeno">Estos cambios también se aplican a los días que tengan el mismo nombre.</p>
      {error && nombre && <p className="error-texto">{error}</p>}
      <button type="submit" className="boton grande" disabled={!!error || ocupado}>
        Guardar
      </button>
      {onQuitar && (
        <button type="button" className="boton peligro-texto" onClick={onQuitar} disabled={ocupado}>
          Quitar de este día
        </button>
      )}
    </form>
  )
}
