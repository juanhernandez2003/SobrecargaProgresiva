import { useState } from 'react'
import type { Unidad } from '../api/tipos'
import { etiquetaUnidad, fechaCorta, hoyIso, num, numPeso, unidadDe } from '../dominio/formato'
import {
  borrarPesoCorporal, guardarPesoCorporal, PESO_CORPORAL_MAX_KG, PESO_CORPORAL_MIN_KG, usePesosCorporales,
} from '../estado/pesoCorporal'
import { avisar } from './Aviso'
import { CampoPeso, pesoEnKg, valorPreferido, valorVacio, type ValorPeso } from './CampoPeso'

/** Para el peso corporal, −/+ mueven de a 0.1 kg o 0.2 lb. */
const PASOS: Record<Unidad, number> = { KG: 0.1, LB: 0.2 }

/** Cambio entre dos pesos, en la unidad dada: "−0.3 kg", "+1.2 lb" o "=". Color neutro: subir o bajar no es bueno ni malo. */
export function cambioPeso(actualKg: number, anteriorKg: number, u: Unidad): string {
  const d = u === 'LB' ? (actualKg - anteriorKg) / 0.45359237 : actualKg - anteriorKg
  if (Math.abs(d) < 0.05) return '='
  return `${d > 0 ? '+' : '−'}${num(Math.round(Math.abs(d) * 10) / 10)} ${etiquetaUnidad(u)}`
}

/**
 * RN-54: registrar, corregir o borrar el peso de una fecha. Se precarga con el de esa fecha o, si no hay, con el
 * último registrado.
 */
export function FormPeso({
  fecha = hoyIso(), recordatorio = false, onListo, onPosponer,
}: {
  fecha?: string
  recordatorio?: boolean
  onListo?: () => void
  onPosponer?: () => void
}) {
  const pesos = usePesosCorporales()
  const delDia = pesos.find((p) => p.fecha === fecha)
  const base = delDia ?? pesos.find((p) => p.fecha < fecha) ?? pesos[0]
  const [peso, setPeso] = useState<ValorPeso>(() =>
    // RN-71: en la unidad preferida
    base ? valorPreferido(base.peso, unidadDe(base)) : valorVacio(),
  )
  const [borrando, setBorrando] = useState(false)
  const kg = pesoEnKg(peso)
  const valido = kg !== null && kg >= PESO_CORPORAL_MIN_KG - 1e-9 && kg <= PESO_CORPORAL_MAX_KG + 1e-9
  const esHoy = fecha === hoyIso()

  function guardar() {
    if (!valido || kg === null) return
    guardarPesoCorporal(fecha, kg, peso.unidad)
    avisar(delDia ? 'Peso actualizado' : 'Peso guardado')
    onListo?.()
  }

  return (
    <div className="formulario-serie">
      {recordatorio && <p className="tenue">Pésate y anota el peso con el que cierras el periodo.</p>}
      <CampoPeso valor={peso} onCambio={setPeso} etiqueta={`Peso ${esHoy ? 'de hoy' : 'del día'} · ${fechaCorta(fecha)}`} pasos={PASOS} />
      {peso.texto.trim() !== '' && !valido && (
        <p className="error-campo">
          Entre {PESO_CORPORAL_MIN_KG} y {PESO_CORPORAL_MAX_KG} kg ({numPeso(PESO_CORPORAL_MIN_KG, 'LB', false)}–
          {numPeso(PESO_CORPORAL_MAX_KG, 'LB', false)} lb)
        </p>
      )}
      <button type="button" className="boton grande" disabled={!valido} onClick={guardar}>
        {delDia ? 'Actualizar peso' : 'Guardar peso'}
      </button>
      {recordatorio && onPosponer && (
        <button type="button" className="boton secundario ancho" onClick={onPosponer}>
          Ahora no
        </button>
      )}
      {!recordatorio && delDia && (
        borrando ? (
          <button type="button" className="boton secundario ancho peligro-texto" onClick={() => {
            borrarPesoCorporal(fecha)
            setBorrando(false)
            avisar('Peso borrado')
            onListo?.()
          }}>
            Confirmar: borrar el peso de este día
          </button>
        ) : (
          <button type="button" className="enlace peligro-texto" onClick={() => setBorrando(true)}>
            Borrar el peso de este día
          </button>
        )
      )}
    </div>
  )
}
