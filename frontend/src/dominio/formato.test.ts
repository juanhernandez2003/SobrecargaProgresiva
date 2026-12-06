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

describe('tiempo', () => {
  it('lee segundos, m:ss y coma', async () => {
    const { leerDuracion } = await import('./formato')
    expect(leerDuracion('45')).toBe(45)
    expect(leerDuracion('1:30')).toBe(90)
    expect(leerDuracion('1,30')).toBe(90)
    expect(leerDuracion('20:00')).toBe(1200)
    expect(leerDuracion('1:02:05')).toBe(3725)
    expect(leerDuracion('1:75')).toBeNull()
    expect(leerDuracion('abc')).toBeNull()
  })

  it('muestra duraciones', async () => {
    const { duracion, textoSerie, resumenSeries } = await import('./formato')
    expect(duracion(45)).toBe('45 s')
    expect(duracion(90)).toBe('1:30')
    expect(duracion(3725)).toBe('1:02:05')
    expect(textoSerie({ peso: 0, reps: 60, unidad: 'KG' }, 'original', 'TIEMPO')).toBe('1:00')
    expect(textoSerie({ peso: 10, reps: 45, unidad: 'KG' }, 'original', 'TIEMPO')).toBe('10 kg × 45 s')
    const base = { id: 'x', sesionId: 's', ejercicioId: 'e', numero: 1, descansoSeg: null, adicional: false, unidad: 'KG' as const }
    expect(resumenSeries([{ ...base, peso: 0, reps: 30 }, { ...base, peso: 0, reps: 60 }], 'original', 'TIEMPO'))
      .toBe('2 series · 30 s–1:00 · sin peso')
  })

  it('muestra el dropset y sugiere el peso de la bajada (RN-47, RN-49)', async () => {
    const { textoSerie, resumenSeries, pesoBajada, numPeso } = await import('./formato')
    const cien = aKg(100, 'LB')
    const serie = { peso: cien, reps: 10, unidad: 'LB' as const, drops: [{ peso: aKg(80, 'LB'), reps: 8, unidad: 'LB' as const }] }
    expect(textoSerie(serie, 'original')).toBe('100 lb × 10 → 80 × 8')
    expect(textoSerie(serie, 'KG')).toBe('45.4 kg × 10 → 36.3 × 8')
    const base = { id: 'x', sesionId: 's', ejercicioId: 'e', numero: 1, descansoSeg: null, adicional: false }
    expect(resumenSeries([{ ...base, ...serie }, { ...base, peso: cien, reps: 9, unidad: 'LB' }], 'original'))
      .toBe('2 series · 9–10 reps · 100 lb · 1 dropset')
    expect(numPeso(pesoBajada(cien, 'LB'), 'LB', true)).toBe('80')
    expect(numPeso(pesoBajada(40, 'KG'), 'KG', true)).toBe('30')
    expect(numPeso(pesoBajada(aKg(5, 'LB'), 'LB'), 'LB', true)).toBe('0')
  })

  it('muestra las series unilaterales y la duración del entreno (RN-50, RN-53)', async () => {
    const { textoSerie, resumenSeries, reloj, duracionEntreno } = await import('./formato')
    const lb = (n: number) => aKg(n, 'LB')
    const igual = { peso: lb(20), reps: 10, unidad: 'LB' as const, izquierda: { peso: lb(20), reps: 12, unidad: 'LB' as const } }
    const distinto = { peso: lb(25), reps: 8, unidad: 'LB' as const, izquierda: { peso: lb(20), reps: 12, unidad: 'LB' as const } }
    expect(textoSerie(igual, 'original')).toBe('20 lb × I 12 · D 10')
    expect(textoSerie(distinto, 'original')).toBe('I 20 lb × 12 · D 25 lb × 8')
    expect(textoSerie({ peso: 0, reps: 40, izquierda: { peso: 0, reps: 45 } }, 'original', 'TIEMPO')).toBe('I 45 s · D 40 s')
    const base = { id: 'x', sesionId: 's', ejercicioId: 'e', numero: 1, descansoSeg: null, adicional: false }
    expect(resumenSeries([{ ...base, ...igual }, { ...base, ...distinto }], 'original')).toBe('2 series · 8–12 reps por lado · 20–25 lb')
    expect(reloj(42 * 60 + 10)).toBe('42:10')
    expect(reloj(3725)).toBe('1:02:05')
    expect(duracionEntreno(65 * 60)).toBe('1 h 05 min')
    expect(duracionEntreno(48 * 60 + 20)).toBe('48 min')
    expect(duracionEntreno(20)).toBe('menos de 1 min')
  })
})
