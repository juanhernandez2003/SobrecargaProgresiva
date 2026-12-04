import type { Vista } from '../dominio/formato'
import { cambiarVista, useVista } from '../estado/vista'

/** RN-41: desplegable para ver los pesos como se registraron, en kg o en lb. Cambia toda la app. */
export function SelectorVista() {
  const vista = useVista()
  return (
    <label className="selector-vista">
      <span className="sr-only">Ver pesos en</span>
      <select value={vista} onChange={(e) => cambiarVista(e.target.value as Vista)} aria-label="Ver pesos en">
        <option value="original">Como se registró</option>
        <option value="KG">En kg</option>
        <option value="LB">En lb</option>
      </select>
    </label>
  )
}
