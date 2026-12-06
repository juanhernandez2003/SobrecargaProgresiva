import { useEffect, useRef, useState } from 'react'
import type { PesoCorporalDto, Unidad } from '../api/tipos'
import { etiquetaUnidad, fechaCorta, hoyIso, num, numPeso, textoPeso, unidadDe, unidadVisible, type Vista } from '../dominio/formato'
import {
  borrarPesoCorporal, cargarPesosCorporales, guardarPesoCorporal, PESO_CORPORAL_MAX_KG, PESO_CORPORAL_MIN_KG,
  posponerRecordatorio, tocaRecordatorio, usePesosCorporales,
} from '../estado/pesoCorporal'
import { useVista } from '../estado/vista'
import { avisar } from './Aviso'
import { CampoPeso, pesoEnKg, valorInicial, type ValorPeso } from './CampoPeso'
import { Hoja } from './Hoja'
import { Icono } from './Icono'

/** Para el peso corporal, −/+ mueven de a 0.1 kg o 0.2 lb. */
const PASOS: Record<Unidad, number> = { KG: 0.1, LB: 0.2 }

/** Cambio frente al registro anterior, en la unidad visible: "−0.3 kg", "+1.2 lb" o "=". */
function cambio(actualKg: number, anteriorKg: number, u: Unidad): { texto: string; clase: string } {
  const d = u === 'LB' ? (actualKg - anteriorKg) / 0.45359237 : actualKg - anteriorKg
  // Subir o bajar de peso no es bueno ni malo por sí solo: el cambio va en color neutro
  if (Math.abs(d) < 0.05) return { texto: '=', clase: 'neutro' }
  return { texto: `${d > 0 ? '+' : '−'}${num(Math.round(Math.abs(d) * 10) / 10)} ${etiquetaUnidad(u)}`, clase: 'neutro' }
}

/**
 * RN-54 y RN-55: tarjeta de peso corporal en el inicio, con su historial, y el recordatorio del domingo al abrir
 * la app.
 */
export function PesoCorporal({ haySesion }: { haySesion: boolean }) {
  const pesos = usePesosCorporales()
  const vista = useVista()
  const [hoja, setHoja] = useState<'historial' | 'recordatorio' | null>(null)
  const [cargado, setCargado] = useState(false)
  const revisado = useRef(false)

  useEffect(() => {
    cargarPesosCorporales().catch(() => undefined).finally(() => setCargado(true))
  }, [])

  // RN-55: se revisa una sola vez al abrir la app, cuando ya se sabe si hoy hay registro (o sin red, con lo del
  // teléfono). Así, borrar el peso de hoy desde el historial no vuelve a abrir el recordatorio.
  useEffect(() => {
    if (!cargado || revisado.current) return
    revisado.current = true
    if (tocaRecordatorio(pesos, haySesion)) setHoja('recordatorio')
  }, [cargado, pesos, haySesion])

  const ultimo = pesos[0]
  const previo = pesos[1]
  const u = ultimo ? unidadVisible(vista, unidadDe(ultimo)) : 'KG'

  function cerrar() {
    if (hoja === 'recordatorio') posponerRecordatorio()
    setHoja(null)
  }

  return (
    <>
      <section className="tarjeta peso-corporal">
        <div className="fila-entre">
          <h2 className="titulo-seccion">Peso corporal</h2>
          <button type="button" className="enlace pequeno" onClick={() => setHoja('historial')}>
            {ultimo ? 'Historial' : 'Registrar'}
          </button>
        </div>
        {ultimo ? (
          <button type="button" className="peso-corporal-boton" onClick={() => setHoja('historial')}>
            <span className="peso-corporal-valor">{textoPeso(ultimo.peso, u, u === unidadDe(ultimo))}</span>
            <span className="tenue pequeno">
              {fechaCorta(ultimo.fecha)}
              {previo && (
                <>
                  {' · '}
                  <span className={`delta ${cambio(ultimo.peso, previo.peso, u).clase}`}>{cambio(ultimo.peso, previo.peso, u).texto}</span>
                  {` desde el ${fechaCorta(previo.fecha)}`}
                </>
              )}
            </span>
          </button>
        ) : (
          <p className="tenue">Pésate el domingo y anota con cuánto cierras la semana.</p>
        )}
      </section>

      <Hoja
        abierta={hoja !== null}
        onCerrar={cerrar}
        titulo={hoja === 'recordatorio' ? 'Es domingo: ¿cuánto pesas?' : 'Peso corporal'}
      >
        {hoja && (
          <FormPeso
            key={hoja}
            pesos={pesos}
            recordatorio={hoja === 'recordatorio'}
            vista={vista}
            onListo={() => {
              if (hoja === 'recordatorio') setHoja(null)
            }}
            onPosponer={cerrar}
          />
        )}
      </Hoja>
    </>
  )
}

function FormPeso({
  pesos, recordatorio, vista, onListo, onPosponer,
}: {
  pesos: PesoCorporalDto[]
  recordatorio: boolean
  vista: Vista
  onListo: () => void
  onPosponer: () => void
}) {
  const hoy = hoyIso()
  const deHoy = pesos.find((p) => p.fecha === hoy)
  const base = deHoy ?? pesos[0]
  const [peso, setPeso] = useState<ValorPeso>(() =>
    base ? valorInicial(base.peso, unidadDe(base)) : { texto: '', unidad: 'KG', kgExacto: null, origen: 'KG' },
  )
  const [borrando, setBorrando] = useState<string | null>(null)
  const kg = pesoEnKg(peso)
  const valido = kg !== null && kg >= PESO_CORPORAL_MIN_KG - 1e-9 && kg <= PESO_CORPORAL_MAX_KG + 1e-9
  const mostrarError = peso.texto.trim() !== '' && !valido

  function guardar() {
    if (!valido || kg === null) return
    guardarPesoCorporal(hoy, kg, peso.unidad)
    avisar(deHoy ? 'Peso de hoy actualizado' : 'Peso guardado')
    onListo()
  }

  return (
    <div className="formulario-serie">
      {recordatorio && <p className="tenue">Pésate y anota el peso con el que cierras la semana.</p>}
      <CampoPeso valor={peso} onCambio={setPeso} etiqueta={`Peso de hoy · ${fechaCorta(hoy)}`} pasos={PASOS} />
      {mostrarError && (
        <p className="error-campo">
          Entre {PESO_CORPORAL_MIN_KG} y {PESO_CORPORAL_MAX_KG} kg ({numPeso(PESO_CORPORAL_MIN_KG, 'LB', false)}–
          {numPeso(PESO_CORPORAL_MAX_KG, 'LB', false)} lb)
        </p>
      )}
      <button type="button" className="boton grande" disabled={!valido} onClick={guardar}>
        {deHoy ? 'Actualizar peso de hoy' : 'Guardar peso'}
      </button>
      {recordatorio && (
        <button type="button" className="boton secundario ancho" onClick={onPosponer}>
          Ahora no
        </button>
      )}

      {!recordatorio && pesos.length > 0 && (
        <ul className="lista-series historial-peso">
          {pesos.map((p, i) => {
            const u = unidadVisible(vista, unidadDe(p))
            const anterior = pesos[i + 1]
            const d = anterior ? cambio(p.peso, anterior.peso, u) : null
            return (
              <li key={p.fecha} className="fila-serie estatica">
                <span className="serie-num">{fechaCorta(p.fecha)}</span>
                <span className="serie-valor">{textoPeso(p.peso, u, u === unidadDe(p))}</span>
                <span className="serie-descanso">{d && <span className={`delta ${d.clase}`}>{d.texto}</span>}</span>
                {borrando === p.fecha ? (
                  <button type="button" className="boton pequeno peligro" onClick={() => {
                    borrarPesoCorporal(p.fecha)
                    setBorrando(null)
                  }}>
                    Borrar
                  </button>
                ) : (
                  <button type="button" className="boton-icono pequeno" aria-label={`Borrar el peso del ${fechaCorta(p.fecha)}`}
                    onClick={() => setBorrando(p.fecha)}>
                    <Icono nombre="basura" tam={16} />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
