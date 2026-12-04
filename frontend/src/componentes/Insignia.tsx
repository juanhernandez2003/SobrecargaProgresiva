import type { ResultadoSobrecarga } from '../api/tipos'

/** RN-31: verde si hubo sobrecarga o es la primera vez; ámbar si no. */
export function Insignia({ resultado, incompleto = false }: { resultado: ResultadoSobrecarga; incompleto?: boolean }) {
  const texto = resultado === 'NO_LOGRADA' ? 'Sin sobrecarga' : resultado === 'PRIMERA_VEZ' ? 'Primera vez' : 'Completado'
  return (
    <span className="insignias">
      <span className={`insignia ${resultado === 'NO_LOGRADA' ? 'ambar' : 'verde'}`}>{texto}</span>
      {incompleto && <span className="insignia neutra">incompleto</span>}
    </span>
  )
}
