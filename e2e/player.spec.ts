import { expect, type Locator, type Page } from '@playwright/test'
import { MIX_NAME, REPS_NAME, routineId } from './support/account'
import { expectAccessible, expectMinTarget } from './support/a11y'
import { expectCentered } from './support/centered'
import { test, visit } from './support/fixtures'

const clock = (page: Page): Locator => page.locator('[data-slot=value]')
const control = (page: Page, name: string): Locator => page.getByRole('button', { name, exact: true })

test('runs, pauses, resumes and stops behind a confirmation', async ({ page, request }) => {
  await visit(page, `/run/${await routineId(request, MIX_NAME)}`)
  await expect(page.getByRole('heading', { name: 'Get ready' })).toBeVisible()
  await expect(page.getByRole('timer')).toHaveText('0:10')
  await expect(control(page, 'Start')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Back to workouts' })).toBeVisible()
  await expectCentered(control(page, 'Start'))
  await expectCentered(page.getByRole('link', { name: 'Back to workouts' }))
  await expectAccessible(page)

  await control(page, 'Start').click()
  await expect(page.getByRole('timer')).toHaveText(/^0:0[0-8]$/)
  await expect(control(page, 'Stop')).toBeEnabled()

  await expectMinTarget(control(page, 'Pause'), 48)
  for (const name of ['Previous', 'Restart', 'Skip']) await expectMinTarget(control(page, name), 44)
  // Stretched step controls centre icon and label together.
  for (const name of ['Pause', 'Previous', 'Restart', 'Skip']) await expectCentered(control(page, name))
  await expectAccessible(page)

  await control(page, 'Pause').click()
  await expect(control(page, 'Resume')).toBeVisible()
  const frozen = await clock(page).textContent()
  await page.waitForTimeout(1_300)
  await expect(clock(page)).toHaveText(frozen ?? '')
  await expectAccessible(page)

  await control(page, 'Skip').click()
  await expect(page.getByRole('heading', { name: 'Jumping jack' })).toBeVisible()

  await control(page, 'Stop').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('Stop this workout?')).toBeVisible()
  await expectCentered(dialog.getByRole('button'))
  await expectAccessible(page)
  await control(page, 'Keep going').click()
  await expect(dialog).toBeHidden()

  await control(page, 'Stop').click()
  await control(page, 'Stop workout').click()
  await expect(page.getByRole('heading', { level: 1, name: 'Workout stopped' })).toBeVisible()
  await expectAccessible(page)
})

test('can leave the ready screen without starting a workout', async ({ page, request }) => {
  await visit(page, `/run/${await routineId(request, MIX_NAME)}`)
  const back = page.getByRole('link', { name: 'Back to workouts' })
  await expectMinTarget(back, 44)
  await back.click()
  await expect(page).toHaveURL('/')
})

test('keeps the summary actions reachable on a short landscape screen', async ({ page, request }) => {
  await page.setViewportSize({ width: 667, height: 375 })
  await visit(page, `/run/${await routineId(request, REPS_NAME)}`)
  await control(page, 'Start').click()
  await control(page, 'Stop').click()
  await control(page, 'Stop workout').click()
  await expect(page.getByRole('heading', { name: 'Workout stopped' })).toBeVisible()
  const back = page.getByRole('link', { name: 'Back to workouts' })
  await back.scrollIntoViewIfNeeded()
  await expect(back).toBeInViewport({ ratio: 1 })
  await back.click()
  await expect(page).toHaveURL('/')
})

test('offers Done on a reps step and shows the summary once the routine ends', async ({ page, request }) => {
  await visit(page, `/run/${await routineId(request, REPS_NAME)}`)
  await control(page, 'Start').click()
  await control(page, 'Skip').click()
  await expect(page.getByRole('heading', { name: 'Crunch' })).toBeVisible()
  await expect(clock(page)).toHaveText('12')
  await expect(control(page, 'Done')).toBeVisible()
  await expect(control(page, 'Pause')).toHaveCount(0)
  // Rep steps say their count next to what comes next.
  await expect(page.getByText(/12 reps · Then 5 s rest/)).toBeVisible()
  await expectCentered(control(page, 'Done'))
  await expectAccessible(page)

  await control(page, 'Done').click()
  await expect(page.getByRole('heading', { name: 'Rest' })).toBeVisible()
  await expectAccessible(page)
  // The rest runs out by itself, as it would mid-workout.
  await expect(page.getByRole('heading', { name: 'Plank shoulder tap' })).toBeVisible({ timeout: 15_000 })
  // The player ignores a tap right after a step changes, as it would a double tap.
  await page.waitForTimeout(350)

  await control(page, 'Done').click()
  await expect(page.getByRole('heading', { level: 1, name: 'Workout complete' })).toBeVisible()
  await expect(page.getByText('1 / 1')).toBeVisible()
  await expectAccessible(page)
})

test('keeps the keyboard focus on one main control', async ({ page, request }) => {
  await visit(page, `/run/${await routineId(request, MIX_NAME)}`)
  const focused = (): Promise<string | null> => page.evaluate(() => document.activeElement?.textContent?.trim() ?? null)
  await control(page, 'Start').focus()
  await page.keyboard.press('Space')
  await expect.poll(focused).toBe('Pause')
  await page.keyboard.press('Space')
  await expect.poll(focused).toBe('Resume')
})
