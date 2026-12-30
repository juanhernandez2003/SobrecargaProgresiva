// RN-69 y RN-71: precarga del campo de peso cuando la vez pasada el peso se armó sumando lb y kg
import { afterEach, describe, expect, it } from 'vitest'
import { aKg, numPeso } from '../dominio/formato'
import { fijarUnidadPreferida } from '../dominio/preferencia'
import { pesoEnKg, valorPreferido } from './CampoPeso'

// 66 lb + 5 kg = 34.937 kg = 77.023 lb
const sumadoKg = aKg(66, 'LB') + aKg(5, 'KG')

describe('valorPreferido con un peso sumado', () => {
  afterEach(() => fijarUnidadPreferida('LB'))

  it('precarga el total con un decimal, no 77.02', () => {
    const v = valorPreferido(sumadoKg, 'LB', true)
    expect(v.texto).toBe('77')
    expect(v.unidad).toBe('LB')
  })

  it('lo que se guarda sin tocar el campo es el número que se ve', () => {
    const kg = pesoEnKg(valorPreferido(sumadoKg, 'LB', true))!
    expect(kg).toBeCloseTo(aKg(77, 'LB'), 9)
    // la próxima sesión, ya sin desglose, se precarga exacta: 77, no 77.02
    expect(valorPreferido(kg, 'LB').texto).toBe('77')
    expect(numPeso(kg, 'LB', true)).toBe('77')
  })

  it('con kg como unidad preferida, el total va en kg con un decimal', () => {
    fijarUnidadPreferida('KG')
    const v = valorPreferido(sumadoKg, 'LB', true)
    expect(v.texto).toBe('34.9')
    expect(v.unidad).toBe('KG')
    expect(pesoEnKg(v)).toBeCloseTo(34.9, 9)
  })

  it('un peso normal en lb sigue saliendo exacto', () => {
    expect(valorPreferido(aKg(77, 'LB'), 'LB').texto).toBe('77')
    expect(valorPreferido(aKg(22.5, 'LB'), 'LB').texto).toBe('22.5')
    expect(valorPreferido(40, 'KG').texto).toBe('88.2')
  })
})
