import { expect, test } from '@playwright/test'

// Recorre lo que haría alguien en el gym con la demo: empezar el día sugerido,
// registrar una serie, terminar la sesión y verla en el calendario de hoy.
test('registrar una serie y terminar la sesión', async ({ page }) => {
  await page.goto('/')

  // La demo avisa que sus datos son de ejemplo
  await expect(page.getByText('Demo con datos de ejemplo')).toBeVisible()

  // El día sugerido: "Día 1: Push" (el nombre depende del ciclo de la demo)
  const titulo = page.getByRole('heading', { level: 1 })
  await expect(titulo).toContainText(/Día \d+:/)
  const nombreDia = ((await titulo.textContent()) ?? '').split(':')[1].trim()

  await page.getByRole('button', { name: 'Iniciar' }).click()

  // Lista de ejercicios de la sesión: abre el primero
  const ejercicios = page.getByRole('listitem')
  await expect(ejercicios.first()).toBeVisible()
  await ejercicios.first().getByRole('button').first().click()

  await page.getByRole('button', { name: 'Empezar', exact: true }).click()

  // Formulario de la serie: el peso viene con la meta de hoy; si no, se escribe uno
  const peso = page.getByRole('textbox', { name: 'Peso' }).first()
  if ((await peso.inputValue()) === '') await peso.fill('60')
  await page.getByRole('textbox', { name: 'Reps' }).first().fill('8')

  const terminarSerie = page.getByRole('button', { name: 'Terminar serie' })
  await expect(terminarSerie).toBeEnabled()
  await terminarSerie.click()

  // Tras guardar la serie empieza el descanso hasta la siguiente
  await expect(page.getByRole('button', { name: /Empezar serie 2/ })).toBeVisible()

  // Vuelve a la lista: el ejercicio queda en curso, con el descanso corriendo ("Descanso 0:05")
  await page.getByRole('button', { name: 'Volver a los ejercicios' }).click()
  await expect(page.getByText(/^(En curso|Descanso \d+:\d{2})$/)).toBeVisible()

  // Terminar la sesión con ejercicios pendientes pide confirmación
  await page.getByRole('button', { name: 'Terminar sesión' }).first().click()
  await expect(page.getByText('¿Terminar la sesión?')).toBeVisible()
  await page.getByRole('button', { name: 'Terminar igual' }).click()

  // De vuelta al inicio, con el día de hoy marcado en el calendario
  await expect(page.getByRole('button', { name: 'Iniciar' })).toBeVisible()
  const hoy = await page.evaluate(() => new Date().getDate())
  await expect(page.getByRole('button', { name: `${hoy}: ${nombreDia}` })).toBeVisible()
})

test('las pantallas principales abren y vuelven al inicio', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Demo con datos de ejemplo')).toBeVisible()

  for (const pantalla of ['Perfil', 'Rutina', 'Ajustes']) {
    await page.getByRole('button', { name: pantalla, exact: true }).click()
    await expect(page.getByRole('heading', { name: pantalla, level: 1 })).toBeVisible()
    await page.getByRole('button', { name: 'Volver al inicio' }).click()
    await expect(page.getByRole('button', { name: 'Perfil', exact: true })).toBeVisible()
  }
})
