// RN-57: índice de masa corporal a partir del último peso y la altura.

export interface Imc {
  valor: number
  categoria: string
}

/** IMC = kg ÷ m², con un decimal. Null si falta un dato. */
export function calcularImc(pesoKg: number | null | undefined, alturaCm: number | null | undefined): Imc | null {
  if (!pesoKg || !alturaCm || alturaCm <= 0) return null
  const m = alturaCm / 100
  const valor = Math.round((pesoKg / (m * m)) * 10) / 10
  return { valor, categoria: categoriaImc(valor) }
}

/** Rangos de la OMS para adultos. */
export function categoriaImc(valor: number): string {
  if (valor < 18.5) return 'Bajo peso'
  if (valor < 25) return 'Normal'
  if (valor < 30) return 'Sobrepeso'
  return 'Obesidad'
}

export const ADVERTENCIA_IMC =
  'El IMC solo usa tu peso y tu altura: no distingue músculo de grasa. Con mucha masa muscular puede salir alto sin que signifique exceso de grasa.'
