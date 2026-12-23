import type { Medida, PlanEjercicio } from '../api/tipos'
import { duracion, etiquetaUnidad, numPeso, unidadVisible, type Vista } from '../dominio/formato'
import { unidadPreferida } from '../dominio/preferencia'
import { PASO_PESO, type Sugerencia } from '../dominio/progresion'
import { Icono } from './Icono'

const cant = (n: number, medida: Medida) => (medida === 'TIEMPO' ? duracion(n) : String(n))

/** "11 · 11 · 10" o "11" si todas son iguales. */
function metasTexto(metas: number[], medida: Medida): string {
  return new Set(metas).size === 1 ? cant(metas[0], medida) : metas.map((m) => cant(m, medida)).join(' · ')
}

/** RN-66: lo que toca hoy, en una línea: "45 lb × 8–12", "40 lb × 11 · 11 · 10", "13 reps". */
export function textoMeta(p: PlanEjercicio, s: Sugerencia, vista: Vista): string {
  const medida = p.medida ?? 'REPS'
  // RN-69 y RN-71: un peso sumado en kg y lb se muestra como total en la unidad preferida
  const u = unidadVisible(vista, s.mixto ? unidadPreferida() : s.unidad)
  const peso = s.pesoKg > 0 ? `${numPeso(s.pesoKg, u, u === s.unidad && !s.mixto)} ${etiquetaUnidad(u)} × ` : ''
  const reps =
    s.tipo === 'subir'
      ? medida === 'TIEMPO' ? `${duracion(p.repsMin)}–${duracion(p.repsMax)}` : `${p.repsMin}–${p.repsMax}`
      : metasTexto(s.metas.filter((_, i) => s.deTrabajo[i] || s.tipo !== 'descarga'), medida)
  const sufijo = medida === 'TIEMPO' || peso ? '' : ' reps'
  return `${peso}${reps}${sufijo}${p.unilateral ? ' por lado' : ''}`
}

const TITULOS: Record<Sugerencia['tipo'], string> = {
  subir: 'Hoy toca subir',
  mantener: 'Meta de hoy',
  tope: 'Llegaste al tope del rango',
  descarga: 'Hoy: descarga',
}

/** RN-66: tarjeta antes de empezar con el peso y las reps que tocan hoy y por qué. */
export function TarjetaSugerencia({ p, s, vista }: { p: PlanEjercicio; s: Sugerencia; vista: Vista }) {
  const medida = p.medida ?? 'REPS'
  const u = unidadVisible(vista, s.mixto ? unidadPreferida() : s.unidad)
  const peso = (kg: number) => `${numPeso(kg, u, u === s.unidad && !s.mixto)} ${etiquetaUnidad(u)}`
  const tope = cant(p.repsMax, medida)
  const unidadReps = medida === 'TIEMPO' ? '' : ' reps'
  // El disco de más va en la unidad en que se registró la vez pasada (la de los discos del gym)
  const paso = `${PASO_PESO[s.unidad]} ${etiquetaUnidad(s.unidad)}`
  let motivo: string
  if (s.tipo === 'subir') {
    motivo = `La vez pasada llegaste a ${tope}${unidadReps} en todas las series con ${peso(s.pesoAnteriorKg)}. Con ${paso} más, la meta vuelve a ${cant(p.repsMin, medida)}${unidadReps}.`
  } else if (s.tipo === 'mantener') {
    motivo = `Mismo peso y ${medida === 'TIEMPO' ? '5 s más' : 'una rep más'} por serie. Cuando llegues a ${tope}${unidadReps} en todas${s.pesoKg > 0 ? `, subes ${paso}` : ''}.`
  } else if (s.tipo === 'tope') {
    motivo = `Hiciste ${tope}${unidadReps} en todas las series ${medida === 'TIEMPO' ? 'sin peso' : 'a peso corporal'}. Para seguir progresando agrega peso o sube el rango en Rutina; mientras, busca ${medida === 'TIEMPO' ? '5 s' : 'una rep'} más.`
  } else {
    motivo = `10 % menos que la vez pasada (${peso(s.pesoAnteriorKg)}) para recuperar y volver a subir. Busca el tope del rango.`
  }
  return (
    <section className={`tarjeta sugerencia-tarjeta ${s.tipo}`}>
      <p className="referencia-titulo">
        {s.tipo === 'subir' && <Icono nombre="subir" tam={14} />} {TITULOS[s.tipo]}
      </p>
      <p className="sugerencia-meta">{textoMeta(p, s, vista)}</p>
      <p className="tenue pequeno">{motivo}</p>
    </section>
  )
}

/** RN-67: aviso cuando el ejercicio lleva 3 o más sesiones seguidas sin sobrecarga. */
export function TarjetaEstancamiento({
  sesiones, descarga, puedeCambiar, onDescarga, onCambiar,
}: {
  sesiones: number
  descarga: boolean
  puedeCambiar: boolean
  onDescarga: () => void
  onCambiar: () => void
}) {
  return (
    <section className="tarjeta estancado">
      <p className="estancado-titulo">
        {sesiones >= 5 ? '5 o más' : sesiones} sesiones seguidas sin sobrecarga
      </p>
      <p className="tenue pequeno">
        Puede ser cansancio acumulado o que el ejercicio ya no te rinde. Prueba una de estas:
      </p>
      <div className="estancado-acciones">
        <button type="button" className={`boton pequeno ${descarga ? '' : 'secundario'}`} onClick={onDescarga} aria-pressed={descarga}>
          {descarga ? 'Quitar la descarga' : 'Bajar 10 % hoy'}
        </button>
        {puedeCambiar && (
          <button type="button" className="boton pequeno secundario" onClick={onCambiar}>
            <Icono nombre="cambiar" tam={14} /> Cambiar ejercicio
          </button>
        )}
      </div>
      <p className="tenue pequeno">O cambia el rango de reps en Rutina.</p>
    </section>
  )
}
