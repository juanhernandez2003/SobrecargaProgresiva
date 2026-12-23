import { describe, expect, it } from 'vitest'
import type { PlanEjercicio, SerieDto } from '../api/tipos'
import { escribirDesglose, leerDesglose, textoDesglose, totalKg } from './desglose'
import { KG_POR_LB, textoSerie } from './formato'
import { fijarUnidadPreferida } from './preferencia'
import { estancado, pesoDescarga, pesoMas, pesoSegunSugerencia, sugerencia } from './progresion'

const lb = (v: number) => v * KG_POR_LB

function serie(n: number, peso: number, reps: number, extra: Partial<SerieDto> = {}): SerieDto {
  return { id: `s${n}`, sesionId: 'a', ejercicioId: 'e', numero: n, peso, reps, descansoSeg: null, adicional: false, unidad: 'KG', ...extra }
}

function plan(series: SerieDto[], extra: Partial<PlanEjercicio> = {}): PlanEjercicio {
  return {
    ejercicioId: 'e', nombre: 'Press', orden: 1, seriesObjetivo: 3, repsMin: 8, repsMax: 12, pesoBase: 0,
    anterior: series.length ? { sesionId: 'a', fecha: '2026-12-01', series } : null, ...extra,
  }
}

describe('RN-66: sugerencia antes de la serie', () => {
  it('sin sesión anterior no sugiere nada', () => {
    expect(sugerencia(plan([]))).toBeNull()
  })

  it('si llegó al tope en todas las series, sube un disco y la meta vuelve al mínimo', () => {
    const s = sugerencia(plan([1, 2, 3].map((n) => serie(n, lb(40), 12, { unidad: 'LB' }))))!
    expect(s.tipo).toBe('subir')
    expect(s.unidad).toBe('LB')
    expect(s.pesoKg).toBeCloseTo(lb(45), 9)
    expect(s.metas).toEqual([8, 8, 8])
  })

  it('en kg sube 2.5', () => {
    const s = sugerencia(plan([serie(1, 40, 12), serie(2, 40, 13)]))!
    expect(s.tipo).toBe('subir')
    expect(s.pesoKg).toBeCloseTo(42.5, 9)
  })

  it('si no llegó al tope, mismo peso y una rep más por serie sin pasar del tope', () => {
    const s = sugerencia(plan([serie(1, 40, 12), serie(2, 40, 10), serie(3, 40, 9)]))!
    expect(s.tipo).toBe('mantener')
    expect(s.pesoKg).toBe(40)
    expect(s.metas).toEqual([12, 11, 10])
  })

  it('solo cuentan las series con el peso de trabajo para decidir si sube', () => {
    // la serie liviana (aproximación) no impide subir
    const s = sugerencia(plan([serie(1, 30, 8), serie(2, 40, 12), serie(3, 40, 12)]))!
    expect(s.tipo).toBe('subir')
    expect(s.deTrabajo).toEqual([false, true, true])
    expect(s.metas).toEqual([8, 8, 8])
    expect(pesoSegunSugerencia(s, 1, 30, 'KG')).toBeNull()
    expect(pesoSegunSugerencia(s, 2, 40, 'KG')).toBeCloseTo(42.5, 9)
  })

  it('a peso corporal en el tope avisa que ya no progresa con reps', () => {
    const s = sugerencia(plan([serie(1, 0, 12), serie(2, 0, 12)]))!
    expect(s.tipo).toBe('tope')
    expect(s.metas).toEqual([13, 13])
  })

  it('por tiempo sube de 5 en 5 segundos hasta el tope', () => {
    const s = sugerencia(plan([serie(1, 0, 40), serie(2, 0, 58)], { medida: 'TIEMPO', repsMin: 30, repsMax: 60 }))!
    expect(s.tipo).toBe('mantener')
    expect(s.metas).toEqual([45, 60])
  })

  it('unilateral: sube solo si los dos lados llegaron al tope', () => {
    const izq = (reps: number) => ({ peso: 10, reps, unidad: 'KG' as const })
    const casi = sugerencia(plan([serie(1, 10, 12, { izquierda: izq(11) })]))!
    expect(casi.tipo).toBe('mantener')
    expect(casi.metas).toEqual([12])
    expect(casi.metasIzq).toEqual([12])
    expect(sugerencia(plan([serie(1, 10, 12, { izquierda: izq(12) })]))!.tipo).toBe('subir')
  })
})

describe('RN-67: estancamiento y descarga', () => {
  it('avisa desde 3 sesiones seguidas sin sobrecarga', () => {
    expect(estancado(plan([], { sesionesSinSobrecarga: 2 }))).toBe(false)
    expect(estancado(plan([], { sesionesSinSobrecarga: 3 }))).toBe(true)
  })

  it('la descarga baja 10 % redondeado al paso y la meta es el tope del rango', () => {
    expect(pesoDescarga(lb(100), 'LB')).toBeCloseTo(lb(90), 9)
    expect(pesoDescarga(40, 'KG')).toBeCloseTo(35, 9) // 36 → 35
    expect(pesoDescarga(lb(20), 'LB')).toBeCloseTo(lb(15), 9) // 18 → 15
    const s = sugerencia(plan([serie(1, 40, 10), serie(2, 40, 9)]), true)!
    expect(s.tipo).toBe('descarga')
    expect(s.pesoKg).toBeCloseTo(35, 9)
    expect(s.metas).toEqual([12, 12])
  })

  it('un disco más respeta la unidad', () => {
    expect(pesoMas(lb(45), 'LB')).toBeCloseTo(lb(50), 9)
    expect(pesoMas(20, 'KG')).toBeCloseTo(22.5, 9)
  })
})

describe('RN-69: pesos sumados en kg y lb', () => {
  it('lee, escribe y suma', () => {
    const partes = leerDesglose('20:KG+25:LB')!
    expect(partes).toEqual([{ valor: 20, unidad: 'KG' }, { valor: 25, unidad: 'LB' }])
    expect(totalKg(partes)).toBeCloseTo(20 + lb(25), 9)
    expect(escribirDesglose(partes)).toBe('20:KG+25:LB')
    expect(textoDesglose(partes)).toBe('20 kg + 25 lb')
    expect(leerDesglose('40:KG')).toBeNull()
    expect(leerDesglose('20:G+25:LB')).toBeNull()
  })

  it('RN-71: como se registró, un peso sumado se muestra como total en la unidad preferida', () => {
    const s = serie(1, 20 + lb(25), 10, { desglose: '20:KG+25:LB' })
    fijarUnidadPreferida('LB')
    expect(textoSerie(s, 'original')).toBe('69.1 lb × 10')
    fijarUnidadPreferida('KG')
    expect(textoSerie(s, 'original')).toBe('31.3 kg × 10')
    expect(textoSerie(s, 'LB')).toBe('69.1 lb × 10')
    // una serie normal sigue en la unidad en que se registró, sin importar la preferida
    expect(textoSerie(serie(2, lb(45), 8, { unidad: 'LB' }), 'original')).toBe('45 lb × 8')
    fijarUnidadPreferida('LB')
  })

  it('RN-71: la sugerencia de un peso sumado se muestra como total y el disco va en la unidad de registro', () => {
    fijarUnidadPreferida('KG')
    const s = sugerencia(plan([1, 2].map((n) => serie(n, 20 + lb(25), 12, { desglose: '20:KG+25:LB' }))))!
    expect(s.tipo).toBe('subir')
    expect(s.mixto).toBe(true)
    expect(s.pesoKg).toBeCloseTo(22.5 + lb(25), 9)
    fijarUnidadPreferida('LB')
  })
})
