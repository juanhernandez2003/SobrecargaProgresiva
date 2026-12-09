import type { EtiquetaFoto } from '../api/tipos'
import { NOMBRE_ETIQUETA } from '../estado/fotos'

const OPCIONES: (EtiquetaFoto | null)[] = ['FRENTE', 'PERFIL', 'ESPALDA', 'OTRA', null]

/** RN-59: etiqueta opcional de la foto (frente, perfil, espalda, otra o sin etiqueta). */
export function Etiquetas({
  valor, onCambio, conTodas = false,
}: {
  valor: EtiquetaFoto | null | 'TODAS'
  onCambio: (e: EtiquetaFoto | null | 'TODAS') => void
  conTodas?: boolean
}) {
  const opciones: (EtiquetaFoto | null | 'TODAS')[] = conTodas ? ['TODAS', ...OPCIONES] : OPCIONES
  return (
    <div className="chips" role="radiogroup" aria-label="Etiqueta">
      {opciones.map((e) => (
        <button key={e ?? 'ninguna'} type="button" role="radio" aria-checked={valor === e}
          className={`chip ${valor === e ? 'activa' : ''}`} onClick={() => onCambio(e)}>
          {e === 'TODAS' ? 'Todas' : e ? NOMBRE_ETIQUETA[e] : 'Sin etiqueta'}
        </button>
      ))}
    </div>
  )
}
