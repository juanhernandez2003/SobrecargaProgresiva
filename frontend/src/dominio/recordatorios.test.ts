import { describe, expect, it } from 'vitest'
import { calcularImc } from './imc'
import { diasEntre, proximoDia, tocaRecordatorio } from './recordatorios'

// 2026-12-06 es domingo (7); 2026-12-08, martes (2)
const domingo = new Date(2026, 11, 6)
const lunes = new Date(2026, 11, 7)
const martes = new Date(2026, 11, 8)

describe('recordatorios (RN-58)', () => {
  it('semanal el domingo', () => {
    const base = { frecuencia: 'SEMANAL' as const, dia: 7 }
    expect(tocaRecordatorio({ ...base, ultimaFecha: null, hoy: domingo })).toBe(true)
    expect(tocaRecordatorio({ ...base, ultimaFecha: null, hoy: lunes })).toBe(false)
    expect(tocaRecordatorio({ ...base, ultimaFecha: '2026-11-29', hoy: domingo })).toBe(true)
    // ya se registró hoy, o el viernes (cuenta para esta semana)
    expect(tocaRecordatorio({ ...base, ultimaFecha: '2026-12-06', hoy: domingo })).toBe(false)
    expect(tocaRecordatorio({ ...base, ultimaFecha: '2026-12-04', hoy: domingo })).toBe(false)
    // se perdió el domingo: toca al abrir el lunes
    expect(tocaRecordatorio({ ...base, ultimaFecha: '2026-11-29', hoy: lunes })).toBe(true)
    expect(tocaRecordatorio({ ...base, ultimaFecha: '2026-12-01', hoy: lunes })).toBe(false)
  })

  it('quincenal, mensual, nunca y pospuesto', () => {
    expect(tocaRecordatorio({ frecuencia: 'QUINCENAL', dia: 7, ultimaFecha: '2026-11-29', hoy: domingo })).toBe(false)
    expect(tocaRecordatorio({ frecuencia: 'QUINCENAL', dia: 7, ultimaFecha: '2026-11-22', hoy: domingo })).toBe(true)
    expect(tocaRecordatorio({ frecuencia: 'MENSUAL', dia: 7, ultimaFecha: '2026-11-15', hoy: domingo })).toBe(false)
    expect(tocaRecordatorio({ frecuencia: 'MENSUAL', dia: 7, ultimaFecha: '2026-11-08', hoy: domingo })).toBe(true)
    expect(tocaRecordatorio({ frecuencia: 'NUNCA', dia: 7, ultimaFecha: null, hoy: domingo })).toBe(false)
    expect(tocaRecordatorio({ frecuencia: 'SEMANAL', dia: 7, ultimaFecha: '2026-11-22', pospuestoHasta: '2026-12-13', hoy: martes })).toBe(false)
  })

  it('fechas', () => {
    expect(diasEntre('2026-11-29', '2026-12-06')).toBe(7)
    expect(proximoDia(7, domingo)).toBe('2026-12-13')
    expect(proximoDia(7, martes)).toBe('2026-12-13')
    expect(proximoDia(3, martes)).toBe('2026-12-09')
  })
})

describe('IMC (RN-57)', () => {
  it('calcula y clasifica', () => {
    expect(calcularImc(72.4, 175)).toEqual({ valor: 23.6, categoria: 'Normal' })
    expect(calcularImc(90, 175)?.categoria).toBe('Sobrepeso')
    expect(calcularImc(72, null)).toBeNull()
  })
})
