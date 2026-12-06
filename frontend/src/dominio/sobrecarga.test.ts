// Mismos casos que backend/src/test/.../EvaluadorSobrecargaTest.java
import { describe, expect, it } from 'vitest'
import { evaluarSobrecarga, type SerieDato } from './sobrecarga'

const series = (n: number, peso: number, reps: number): SerieDato[] =>
  Array.from({ length: n }, () => ({ peso, reps }))
const s = (peso: number, reps: number): SerieDato => ({ peso, reps })

describe('regla de sobrecarga', () => {
  it('sin sesión anterior es primera vez', () => {
    const e = evaluarSobrecarga([], series(3, 40, 10))
    expect(e.resultado).toBe('PRIMERA_VEZ')
    expect(e.volumenHoy).toBe(1200)
  })

  it('subir peso con menos reps es progreso', () => {
    const e = evaluarSobrecarga(series(3, 40, 12), series(3, 45, 8))
    expect(e.resultado).toBe('LOGRADA')
    expect(e.superoPeso).toBe(true)
    expect(e.superoVolumen).toBe(false)
  })

  it('más volumen con el mismo peso es progreso', () => {
    const e = evaluarSobrecarga(series(3, 40, 10), [s(40, 11), s(40, 10), s(40, 10)])
    expect(e.resultado).toBe('LOGRADA')
    expect(e.superoVolumen).toBe(true)
  })

  it('igualar no es progreso', () => {
    const e = evaluarSobrecarga(series(3, 40, 10), series(3, 40, 10))
    expect(e.resultado).toBe('NO_LOGRADA')
    expect(e.repsNecesarias).toBe(1)
  })

  it('menos reps muestra faltante y reps necesarias', () => {
    const e = evaluarSobrecarga(series(3, 40, 10), series(3, 40, 9))
    expect(e.volumenFaltante).toBe(120)
    expect(e.repsNecesarias).toBe(4)
    expect(e.pesoReferencia).toBe(40)
  })

  it('faltan 180 kg con 40 kg son 5 reps', () => {
    const e = evaluarSobrecarga([s(40, 12), s(40, 12), s(40, 11)], [s(20, 1), s(40, 10), s(40, 10), s(40, 10)])
    expect(e.volumenFaltante).toBe(180)
    expect(e.repsNecesarias).toBe(5)
  })

  it('faltan 160 kg con 40 kg son 5 reps porque igualar no cuenta', () => {
    const e = evaluarSobrecarga([s(40, 12), s(40, 11), s(40, 11)], series(3, 40, 10))
    expect(e.volumenFaltante).toBe(160)
    expect(e.repsNecesarias).toBe(5)
  })

  it('con discos de 2.5 calcula bien', () => {
    const e = evaluarSobrecarga(series(3, 22.5, 10), series(3, 22.5, 9))
    expect(e.volumenFaltante).toBe(67.5)
    expect(e.repsNecesarias).toBe(4)
  })

  it('usa el peso de la última serie de hoy', () => {
    const e = evaluarSobrecarga(series(3, 40, 10), [s(40, 5), s(40, 8), s(30, 10)])
    expect(e.volumenFaltante).toBe(380)
    expect(e.repsNecesarias).toBe(13)
    expect(e.pesoReferencia).toBe(30)
  })

  it('a peso corporal compara reps totales', () => {
    const igual = evaluarSobrecarga(series(3, 0, 10), series(3, 0, 10))
    expect(igual.resultado).toBe('NO_LOGRADA')
    expect(igual.comparaPorReps).toBe(true)
    expect(igual.repsNecesarias).toBe(1)
    expect(evaluarSobrecarga(series(3, 0, 10), [s(0, 11), s(0, 10), s(0, 10)]).resultado).toBe('LOGRADA')
  })

  it('lastrar un ejercicio de peso corporal es progreso', () => {
    expect(evaluarSobrecarga(series(3, 0, 10), series(3, 5, 6)).resultado).toBe('LOGRADA')
  })

  it('sin series hoy no hay reps necesarias', () => {
    const e = evaluarSobrecarga(series(3, 40, 10), [])
    expect(e.volumenFaltante).toBe(1200)
    expect(e.repsNecesarias).toBeNull()
  })

  it('el dropset suma volumen y reps pero no peso máximo (RN-48)', () => {
    const hoy = [s(40, 10), s(40, 10), { peso: 40, reps: 10, drops: [s(30, 6)] }]
    const e = evaluarSobrecarga(series(3, 40, 10), hoy)
    expect(e.resultado).toBe('LOGRADA')
    expect(e.superoVolumen).toBe(true)
    expect(e.superoPeso).toBe(false)
    expect(e.volumenHoy).toBe(1380)
    expect(e.repsHoy).toBe(36)
    expect(e.pesoMaxHoy).toBe(40)
  })

  // RN-51: los mismos casos que EvaluadorSobrecargaTest.java
  const uni = (pd: number, rd: number, pi: number, ri: number) => ({ peso: pd, reps: rd, izquierda: { peso: pi, reps: ri } })

  it('unilateral suma los dos lados y el peso máximo es el mayor (RN-51)', () => {
    const e = evaluarSobrecarga([uni(10, 10, 10, 10), uni(10, 10, 10, 10), uni(10, 10, 10, 10)],
      [uni(10, 10, 12, 8), uni(10, 10, 12, 8), uni(10, 10, 12, 8)])
    expect(e.resultado).toBe('LOGRADA')
    expect(e.superoPeso).toBe(true)
    expect(e.superoVolumen).toBe(false)
    expect(e.volumenHoy).toBe(588)
    expect(e.pesoMaxHoy).toBe(12)
    expect(e.repsHoy).toBe(54)
  })

  it('unilateral calcula las reps necesarias por lado (RN-51)', () => {
    const e = evaluarSobrecarga([uni(10, 10, 10, 10), uni(10, 10, 10, 10), uni(10, 10, 10, 10)],
      [uni(10, 10, 10, 10), uni(10, 10, 10, 10)])
    expect(e.resultado).toBe('NO_LOGRADA')
    expect(e.porLado).toBe(true)
    expect(e.volumenFaltante).toBe(200)
    expect(e.repsNecesarias).toBe(11)
    expect(e.pesoReferencia).toBe(10)
  })

  it('unilateral a peso corporal reparte las reps entre los lados (RN-51)', () => {
    const e = evaluarSobrecarga([uni(0, 10, 0, 10), uni(0, 10, 0, 10), uni(0, 10, 0, 10)],
      [uni(0, 10, 0, 10), uni(0, 10, 0, 10), uni(0, 5, 0, 5)])
    expect(e.comparaPorReps).toBe(true)
    expect(e.repsNecesarias).toBe(6)
  })
})
