// RN-39 a RN-41: conversiones y formato de pesos
import { describe, expect, it } from 'vitest'
import { aKg, numPeso, resumenSeries, textoSerie } from './formato'

const veinteLb = aKg(20, 'LB') // 9.0718474 kg

describe('unidades', () => {
  it('20 lb ida y vuelta queda exacto', () => {
    expect(veinteLb).toBeCloseTo(9.0718474, 7)
    expect(numPeso(veinteLb, 'LB', true)).toBe('20')
  })

  it('convertido se muestra con un decimal', () => {
    expect(numPeso(veinteLb, 'KG', false)).toBe('9.1')
    expect(numPeso(40, 'LB', false)).toBe('88.2')
  })

  it('la vista decide la unidad que se muestra', () => {
    const s = { peso: veinteLb, reps: 10, unidad: 'LB' as const }
    expect(textoSerie(s, 'original')).toBe('20 lb × 10')
    expect(textoSerie(s, 'LB')).toBe('20 lb × 10')
    expect(textoSerie(s, 'KG')).toBe('9.1 kg × 10')
  })

  it('series sin unidad (datos antiguos) son kg', () => {
    expect(textoSerie({ peso: 40, reps: 8, unidad: null }, 'original')).toBe('40 kg × 8')
  })

  it('el resumen usa la unidad común, o kg si se mezclan', () => {
    const base = { id: 'x', sesionId: 's', ejercicioId: 'e', numero: 1, descansoSeg: null, adicional: false }
    const enLb = [{ ...base, peso: veinteLb, reps: 10, unidad: 'LB' as const }, { ...base, peso: aKg(25, 'LB'), reps: 8, unidad: 'LB' as const }]
    expect(resumenSeries(enLb, 'original')).toBe('2 series · 8–10 reps · 20–25 lb')
    const mezcla = [enLb[0], { ...base, peso: 10, reps: 8, unidad: 'KG' as const }]
    expect(resumenSeries(mezcla, 'original')).toBe('2 series · 8–10 reps · 9.1–10 kg')
  })
})
