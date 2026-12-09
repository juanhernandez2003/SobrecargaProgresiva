import { useEffect, useRef, useState } from 'react'
import { diaIso, NOMBRE_DIA, proximoDia, tocaRecordatorio } from '../dominio/recordatorios'
import { guardar, leer } from '../estado/almacen'
import { cargarFotos, fotosActuales } from '../estado/fotos'
import { cargarPerfil, perfilActual } from '../estado/perfil'
import { cargarPesosCorporales, pesosActuales } from '../estado/pesoCorporal'
import { AgregarFotos, GuiaPose } from './AgregarFotos'
import { Hoja } from './Hoja'
import { useFotos } from '../estado/fotos'
import { FormPeso } from './PesoCorporal'

type Tipo = 'peso' | 'fotos'
const clavePospuesto = (t: Tipo) => `recordatorio.${t}.pospuesto`

/**
 * RN-58: al abrir el inicio (una vez), con los datos ya cargados (o sin red, con lo del teléfono), revisa si
 * toca pedir el peso o las fotos según la frecuencia y el día elegidos en Ajustes. Primero el peso y luego las
 * fotos. No interrumpe una sesión en curso.
 */
export function Recordatorios({ haySesion }: { haySesion: boolean }) {
  const fotos = useFotos()
  const [cola, setCola] = useState<Tipo[]>([])
  const [agregando, setAgregando] = useState(false)
  const revisado = useRef(false)

  useEffect(() => {
    let vivo = true
    Promise.allSettled([cargarPerfil(), cargarPesosCorporales(), cargarFotos()]).then(() => {
      if (!vivo || revisado.current) return
      revisado.current = true
      if (haySesion) return
      const p = perfilActual()
      const toca: Tipo[] = []
      if (tocaRecordatorio({
        frecuencia: p.recordatorioPeso, dia: p.diaPeso, ultimaFecha: pesosActuales()[0]?.fecha ?? null,
        pospuestoHasta: leer<string | null>(clavePospuesto('peso'), null),
      })) toca.push('peso')
      if (tocaRecordatorio({
        frecuencia: p.recordatorioFotos, dia: p.diaFotos, ultimaFecha: fotosActuales()[0]?.fecha ?? null,
        pospuestoHasta: leer<string | null>(clavePospuesto('fotos'), null),
      })) toca.push('fotos')
      setCola(toca)
    })
    return () => {
      vivo = false
    }
  }, [haySesion])

  const actual = cola[0] ?? null
  const siguiente = () => setCola((c) => c.slice(1))
  function posponer(t: Tipo) {
    const p = perfilActual()
    guardar(clavePospuesto(t), proximoDia(t === 'peso' ? p.diaPeso : p.diaFotos))
    siguiente()
  }
  const hoy = new Date()
  const titulo = (t: Tipo) => {
    const dia = t === 'peso' ? perfilActual().diaPeso : perfilActual().diaFotos
    const prefijo = diaIso(hoy) === dia ? `Es ${NOMBRE_DIA[dia].toLowerCase()}: ` : ''
    const texto = t === 'peso' ? `${prefijo}¿cuánto pesas?` : `${prefijo}toca tus fotos de progreso`
    const i = texto.startsWith('¿') ? 1 : 0
    return texto.slice(0, i) + texto[i].toUpperCase() + texto.slice(i + 1)
  }

  return (
    <>
      <Hoja abierta={actual === 'peso'} onCerrar={() => posponer('peso')} titulo={titulo('peso')}>
        {actual === 'peso' && (
          <>
            <FormPeso recordatorio onListo={siguiente} onPosponer={() => posponer('peso')} />
          </>
        )}
      </Hoja>
      <Hoja abierta={actual === 'fotos'} onCerrar={() => posponer('fotos')} titulo={titulo('fotos')}>
        {actual === 'fotos' && (
          <div className="formulario-serie">
            <p className="tenue">Tómalas con la misma luz y la misma pose para que se puedan comparar.</p>
            <GuiaPose fotos={fotos} />
            <button type="button" className="boton grande ancho" onClick={() => {
              siguiente()
              setAgregando(true)
            }}>
              Agregar fotos
            </button>
            <button type="button" className="boton secundario ancho" onClick={() => posponer('fotos')}>
              Ahora no
            </button>
          </div>
        )}
      </Hoja>
      <AgregarFotos abierta={agregando} onCerrar={() => setAgregando(false)} />
    </>
  )
}
