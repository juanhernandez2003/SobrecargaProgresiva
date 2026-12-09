import { useState } from 'react'
import type { FotoDto } from '../api/tipos'
import { fechaLarga, hoyIso } from '../dominio/formato'
import { borrarFotos, cambiarFoto, guardarEnTelefono } from '../estado/fotos'
import { avisar } from './Aviso'
import { Etiquetas } from './Etiquetas'
import { FotoImg } from './FotoImg'
import { Hoja } from './Hoja'
import { Icono } from './Icono'

/** RN-60: ver una foto en grande, cambiar su fecha o etiqueta, guardarla en el teléfono o borrarla. */
export function VisorFoto({ foto, onCerrar }: { foto: FotoDto | null; onCerrar: () => void }) {
  return (
    <Hoja abierta={foto !== null} onCerrar={onCerrar} titulo={foto ? fechaLarga(foto.fecha) : undefined}>
      {foto && <Contenido key={foto.id} foto={foto} onCerrar={onCerrar} />}
    </Hoja>
  )
}

function Contenido({ foto, onCerrar }: { foto: FotoDto; onCerrar: () => void }) {
  const [borrando, setBorrando] = useState(false)
  const [ocupado, setOcupado] = useState(false)

  async function cambiar(fecha: string, etiqueta: FotoDto['etiqueta']) {
    try {
      await cambiarFoto(foto, fecha, etiqueta)
    } catch (e) {
      avisar(e instanceof Error ? e.message : 'No se pudo cambiar')
    }
  }

  return (
    <div className="visor">
      <FotoImg id={foto.id} tipo="imagen" className="visor-foto" />
      <Etiquetas valor={foto.etiqueta} onCambio={(e) => void cambiar(foto.fecha, e === 'TODAS' ? null : e)} />
      <label className="campo">
        <span>Fecha</span>
        <input type="date" value={foto.fecha} max={hoyIso()} onChange={(e) => e.target.value && void cambiar(e.target.value, foto.etiqueta)} />
      </label>
      <button type="button" className="boton secundario ancho" disabled={ocupado} onClick={async () => {
        setOcupado(true)
        try {
          const r = await guardarEnTelefono([foto])
          if (r === 'descargado') avisar('Foto descargada')
        } catch (e) {
          avisar(e instanceof Error ? e.message : 'No se pudo guardar')
        } finally {
          setOcupado(false)
        }
      }}>
        <Icono nombre="compartir" tam={18} /> Guardar en el teléfono
      </button>
      {borrando ? (
        <button type="button" className="boton peligro ancho" disabled={ocupado} onClick={async () => {
          setOcupado(true)
          try {
            await borrarFotos([foto.id])
            avisar('Foto borrada')
            onCerrar()
          } catch (e) {
            avisar(e instanceof Error ? e.message : 'No se pudo borrar')
            setOcupado(false)
          }
        }}>
          Confirmar: borrar esta foto
        </button>
      ) : (
        <button type="button" className="enlace peligro-texto" onClick={() => setBorrando(true)}>
          Borrar foto
        </button>
      )}
    </div>
  )
}
