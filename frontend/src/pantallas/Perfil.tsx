import { useEffect, useMemo, useState } from 'react'
import type { FotoDto } from '../api/tipos'
import { AgregarFotos } from '../componentes/AgregarFotos'
import { avisar } from '../componentes/Aviso'
import { CompararFotos } from '../componentes/CompararFotos'
import { FotoImg } from '../componentes/FotoImg'
import { GraficaPeso } from '../componentes/GraficaPeso'
import { Fondo } from '../componentes/Fondo'
import { Hoja } from '../componentes/Hoja'
import { Icono } from '../componentes/Icono'
import { BarraAlmacenamiento, LiberarEspacio } from '../componentes/LiberarEspacio'
import { cambioPeso, FormPeso } from '../componentes/PesoCorporal'
import { SelectorVista } from '../componentes/SelectorVista'
import { VisorFoto } from '../componentes/VisorFoto'
import {
  fechaCorta, fechaLarga, hoyIso, MESES_LARGOS, mesAnio, num, textoPeso, unidadDe, unidadVisible,
} from '../dominio/formato'
import { ADVERTENCIA_IMC, calcularImc } from '../dominio/imc'
import {
  cargarAlmacenamiento, cargarFotos, NOMBRE_ETIQUETA, UMBRAL_AVISO, useAlmacenamiento, useFotos,
} from '../estado/fotos'
import { cargarPerfil, guardarPerfil, usePerfil } from '../estado/perfil'
import { cargarPesosCorporales, usePesosCorporales } from '../estado/pesoCorporal'
import { useVista } from '../estado/vista'

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const ALTURA_MIN = 100
const ALTURA_MAX = 250

/** RN-56 a RN-62: tus datos, tu peso en el tiempo, tus fotos de progreso y el almacenamiento. */
export function Perfil({ onVolver }: { onVolver: () => void }) {
  const perfil = usePerfil()
  const pesos = usePesosCorporales()
  const fotos = useFotos()
  const almacenamiento = useAlmacenamiento()
  const vista = useVista()

  const [altura, setAltura] = useState(perfil.alturaCm ? num(perfil.alturaCm) : '')
  const [dia, setDia] = useState<string | null>(null)
  const [agregarEn, setAgregarEn] = useState<string | null>(null)
  const [visor, setVisor] = useState<FotoDto | null>(null)
  const [comparando, setComparando] = useState(false)
  const [liberando, setLiberando] = useState(false)
  const [todas, setTodas] = useState(false)
  const ahora = new Date()
  const [anio, setAnio] = useState(ahora.getFullYear())
  const [mes, setMes] = useState(ahora.getMonth())

  useEffect(() => {
    cargarPerfil().then((p) => setAltura(p.alturaCm ? num(p.alturaCm) : '')).catch(() => undefined)
    void cargarPesosCorporales().catch(() => undefined)
    void cargarFotos().catch(() => undefined)
    void cargarAlmacenamiento().catch(() => undefined)
  }, [])

  // RN-56: altura en cm, entre 100 y 250
  const alturaNum = altura.trim() === '' ? null : Number(altura.replace(',', '.'))
  const alturaValida = alturaNum === null || (Number.isFinite(alturaNum) && alturaNum >= ALTURA_MIN && alturaNum <= ALTURA_MAX)
  const alturaCambio = (alturaNum ?? null) !== (perfil.alturaCm ?? null)

  const ultimo = pesos[0]
  const previo = pesos[1]
  const u = ultimo ? unidadVisible(vista, unidadDe(ultimo)) : 'KG'
  const imc = calcularImc(ultimo?.peso, perfil.alturaCm)

  const fotosPorFecha = useMemo(() => {
    const m = new Map<string, FotoDto[]>()
    fotos.forEach((f) => m.set(f.fecha, [...(m.get(f.fecha) ?? []), f]))
    return m
  }, [fotos])
  const fechasConFotos = fotosPorFecha.size
  const visibles = todas ? fotos : fotos.slice(0, 12)
  const porMes = useMemo(() => {
    const m = new Map<string, FotoDto[]>()
    visibles.forEach((f) => m.set(f.fecha.slice(0, 7), [...(m.get(f.fecha.slice(0, 7)) ?? []), f]))
    return [...m.entries()]
  }, [visibles])

  function moverMes(delta: number) {
    const f = new Date(anio, mes + delta, 1)
    setAnio(f.getFullYear())
    setMes(f.getMonth())
  }

  return (
    <main className="pantalla perfil">
      <Fondo foto="luces" />
      <header className="barra">
        <button type="button" className="boton-icono" onClick={onVolver} aria-label="Volver al inicio">
          <Icono nombre="atras" />
        </button>
        <div className="barra-centro">
          <h1 className="barra-titulo">Perfil</h1>
        </div>
        <span className="barra-hueco" />
      </header>

      <div className="fila-vista">
        <SelectorVista />
      </div>

      {almacenamiento && almacenamiento.porcentaje >= UMBRAL_AVISO && (
        <section className="tarjeta aviso-espacio">
          <p className="titulo-tarjeta">Almacenamiento casi lleno ({num(almacenamiento.porcentaje)} %)</p>
          <p className="tenue">Guarda en tu teléfono las fotos que no necesites en la app y bórralas para liberar espacio.</p>
          <button type="button" className="boton ancho" onClick={() => setLiberando(true)}>Liberar espacio</button>
        </section>
      )}

      {/* RN-56 y RN-57 */}
      <section className="tarjeta">
        <h2 className="titulo-seccion">Tus datos</h2>
        <div className="datos-perfil">
          <label className="campo dato">
            <span>Altura</span>
            <span className="campo-con-sufijo">
              <input value={altura} onChange={(e) => setAltura(e.target.value)} inputMode="decimal" placeholder="175"
                aria-label="Altura en centímetros" enterKeyHint="done" />
              <span className="tenue">cm</span>
            </span>
          </label>
          <div className="dato">
            <span className="tenue pequeno">Peso actual</span>
            <span className="dato-valor">{ultimo ? textoPeso(ultimo.peso, u, u === unidadDe(ultimo)) : '–'}</span>
            {ultimo && (
              <span className="tenue pequeno">
                {fechaCorta(ultimo.fecha)}{previo ? ` · ${cambioPeso(ultimo.peso, previo.peso, u)}` : ''}
              </span>
            )}
          </div>
          <div className="dato">
            <span className="tenue pequeno">IMC</span>
            <span className="dato-valor">{imc ? num(imc.valor) : '–'}</span>
            {imc && <span className="tenue pequeno">{imc.categoria}</span>}
          </div>
        </div>
        {!alturaValida && <p className="error-campo">La altura va en centímetros, entre {ALTURA_MIN} y {ALTURA_MAX}.</p>}
        {alturaCambio && alturaValida && (
          <button type="button" className="boton pequeno" onClick={() => {
            guardarPerfil({ alturaCm: alturaNum })
            avisar('Altura guardada')
          }}>
            Guardar altura
          </button>
        )}
        {imc ? (
          <p className="nota-imc">{ADVERTENCIA_IMC}</p>
        ) : (
          <p className="tenue pequeno">{perfil.alturaCm ? 'Registra tu peso para calcular el IMC.' : 'Escribe tu altura para calcular tu IMC.'}</p>
        )}
        <button type="button" className="boton secundario ancho" onClick={() => setDia(hoyIso())}>
          Registrar peso de hoy
        </button>
      </section>

      {/* RN-57 */}
      <section className="tarjeta">
        <h2 className="titulo-seccion">Tu peso en el tiempo</h2>
        <GraficaPeso pesos={pesos} vista={vista} />
      </section>

      {/* RN-56: calendario de pesos y fotos */}
      <section className="calendario" aria-label="Calendario de pesos y fotos">
        <div className="cal-cabecera">
          <button type="button" className="boton-icono" onClick={() => moverMes(-1)} aria-label="Mes anterior">
            <Icono nombre="izq" />
          </button>
          <h2>{MESES_LARGOS[mes]} {anio}</h2>
          <button type="button" className="boton-icono" onClick={() => moverMes(1)} aria-label="Mes siguiente">
            <Icono nombre="der" />
          </button>
        </div>
        <CalendarioPerfil anio={anio} mes={mes} onTocar={setDia} fotosPorFecha={fotosPorFecha} />
        <p className="tenue pequeno centrado">Toca un día para registrar el peso o agregar fotos.</p>
      </section>

      {/* RN-59 y RN-60 */}
      <section className="tarjeta">
        <div className="fila-entre">
          <h2 className="titulo-seccion">Fotos de progreso</h2>
          <span className="tenue pequeno">{fotos.length} {fotos.length === 1 ? 'foto' : 'fotos'}</span>
        </div>
        <div className="botones-fila">
          <button type="button" className="boton" onClick={() => setAgregarEn(hoyIso())}>
            <Icono nombre="camara" tam={18} /> Agregar foto
          </button>
          <button type="button" className="boton secundario" disabled={fechasConFotos < 2} onClick={() => setComparando(true)}>
            <Icono nombre="comparar" tam={18} /> Comparar
          </button>
        </div>
        {fotos.length === 0 && <p className="tenue">Aún no tienes fotos. Agrega la primera para ver tu progreso con el tiempo.</p>}
        {porMes.map(([m, lista]) => (
          <div key={m} className="grupo-fotos">
            <p className="tenue pequeno">{mesAnio(m)}</p>
            <div className="cuadricula-fotos">
              {lista.map((f) => (
                <button key={f.id} type="button" className="miniatura" onClick={() => setVisor(f)}
                  aria-label={`Foto del ${fechaLarga(f.fecha)}`}>
                  <FotoImg id={f.id} />
                  <span className="miniatura-pie">{fechaCorta(f.fecha)}{f.etiqueta ? ` · ${NOMBRE_ETIQUETA[f.etiqueta]}` : ''}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
        {fotos.length > 12 && (
          <button type="button" className="enlace" onClick={() => setTodas((t) => !t)}>
            {todas ? 'Ver menos' : `Ver las ${fotos.length} fotos`}
          </button>
        )}
      </section>

      {/* RN-61 y RN-62 */}
      <section className="tarjeta">
        <h2 className="titulo-seccion">Almacenamiento</h2>
        <BarraAlmacenamiento />
        <button type="button" className="boton secundario ancho" disabled={fotos.length === 0} onClick={() => setLiberando(true)}>
          Liberar espacio
        </button>
      </section>

      <Hoja abierta={dia !== null} onCerrar={() => setDia(null)} titulo={dia ? fechaLarga(dia) : undefined}>
        {dia && (
          <div className="formulario-serie" key={dia}>
            <FormPeso fecha={dia} onListo={() => setDia(null)} />
            <h3 className="titulo-seccion">Fotos del día</h3>
            {(fotosPorFecha.get(dia) ?? []).length > 0 ? (
              <div className="cuadricula-fotos">
                {(fotosPorFecha.get(dia) ?? []).map((f) => (
                  <button key={f.id} type="button" className="miniatura" onClick={() => {
                    setDia(null)
                    setVisor(f)
                  }}>
                    <FotoImg id={f.id} />
                    <span className="miniatura-pie">{f.etiqueta ? NOMBRE_ETIQUETA[f.etiqueta] : 'Sin etiqueta'}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="tenue pequeno">Sin fotos este día.</p>
            )}
            <button type="button" className="boton secundario ancho" onClick={() => {
              setAgregarEn(dia)
              setDia(null)
            }}>
              <Icono nombre="camara" tam={18} /> Agregar foto de este día
            </button>
          </div>
        )}
      </Hoja>

      <AgregarFotos abierta={agregarEn !== null} fechaInicial={agregarEn ?? undefined} onCerrar={() => setAgregarEn(null)} />
      <VisorFoto foto={visor} onCerrar={() => setVisor(null)} />
      <CompararFotos abierta={comparando} onCerrar={() => setComparando(false)} />
      <LiberarEspacio abierta={liberando} onCerrar={() => setLiberando(false)} />
    </main>
  )
}

/** RN-56: cada día muestra su peso en pequeño y un punto si tiene fotos. Se pueden tocar hasta hoy. */
function CalendarioPerfil({
  anio, mes, onTocar, fotosPorFecha,
}: {
  anio: number
  mes: number
  onTocar: (fecha: string) => void
  fotosPorFecha: Map<string, FotoDto[]>
}) {
  const pesos = usePesosCorporales()
  const vista = useVista()
  const hoy = hoyIso()
  const porFecha = new Map(pesos.map((p) => [p.fecha, p]))
  const diasMes = new Date(anio, mes + 1, 0).getDate()
  const desfase = (new Date(anio, mes, 1).getDay() + 6) % 7
  const celdas = []
  for (let i = 0; i < desfase; i++) celdas.push(<div key={`v${i}`} className="cal-celda vacia" />)
  for (let d = 1; d <= diasMes; d++) {
    const fecha = `${anio}-${String(mes + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const p = porFecha.get(fecha)
    const nFotos = fotosPorFecha.get(fecha)?.length ?? 0
    const u = p ? unidadVisible(vista, unidadDe(p)) : 'KG'
    const futuro = fecha > hoy
    celdas.push(
      <button key={fecha} type="button" disabled={futuro}
        className={['cal-celda', fecha === hoy && 'hoy', (p || nFotos) && 'con-datos'].filter(Boolean).join(' ')}
        onClick={() => onTocar(fecha)}
        aria-label={`${d}${p ? `: ${textoPeso(p.peso, u, u === unidadDe(p))}` : ''}${nFotos ? `, ${nFotos} ${nFotos === 1 ? 'foto' : 'fotos'}` : ''}`}>
        <span className="cal-num">{d}</span>
        {p && <span className="cal-peso">{textoPeso(p.peso, u, u === unidadDe(p)).replace(/ (kg|lb)$/, '')}</span>}
        {nFotos > 0 && <span className="cal-fotos" aria-hidden>{nFotos > 1 ? nFotos : ''}</span>}
      </button>,
    )
  }
  return (
    <div className="cal-grilla">
      {DIAS.map((d) => <div key={d} className="cal-dia-semana">{d}</div>)}
      {celdas}
    </div>
  )
}

