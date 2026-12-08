import { expect } from '@playwright/test'
import { MIX_NAME, REPS_NAME, routineId } from './support/account'
import { expectAccessible, expectMinTarget } from './support/a11y'
import { expectCentered } from './support/centered'
import { test, visit } from './support/fixtures'

test('lists the seeded routines', async ({ page }) => {
  await visit(page, '/')
  await expect(page.getByRole('heading', { level: 1, name: 'Your workouts' })).toBeVisible()
  for (const name of [MIX_NAME, REPS_NAME]) await expect(page.getByRole('heading', { level: 2, name })).toBeVisible()
  // Icon-only buttons render square and centre their icon ("Edit" is a link).
  for (const name of ['Edit workout', 'Delete workout']) {
    for (const control of await page.getByLabel(name, { exact: true }).all()) {
      await expectMinTarget(control, 44)
      await expectCentered(control)
    }
  }
  // Every other button centres its content too, a stretched one ("Start") its icon and label together.
  await expectCentered(page.getByRole('button', { name: /theme$|^Switch to|^Account menu$/ }))
  await expectCentered(page.getByRole('link', { name: /^(Start|New workout)$/ }))
  await expectAccessible(page)

  await page.getByLabel('Delete workout', { exact: true }).first().click()
  const dialog = page.getByRole('dialog')
  await expectCentered(dialog.getByRole('button'))
  await expectAccessible(page)
  for (const button of await dialog.getByRole('button').all()) await expectMinTarget(button, 44)
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('heading', { level: 2, name: MIX_NAME })).toBeVisible()
})

test('confirms before discarding an interrupted run', async ({ page, request }) => {
  // The player keeps where a run was interrupted in local storage; the list offers to resume from it.
  await page.addInitScript(workoutId => localStorage.setItem('cvicme-v-rytme:run', JSON.stringify({ workoutId, stepIndex: 1, startedAt: Date.now() })), await routineId(request, MIX_NAME))
  await visit(page, '/')
  await expect(page.getByText('Workout in progress')).toBeVisible()
  await page.getByRole('button', { name: 'Discard', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: 'Discard this run?' })).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Discard', exact: true })).toHaveClass(/bg-error/)
  await expectAccessible(page)
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByText('Workout in progress')).toBeVisible()

  await page.getByRole('button', { name: 'Discard', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Discard', exact: true }).click()
  await expect(page.getByText('Workout in progress')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('cvicme-v-rytme:run'))).toBeNull()
})

test('offers a retry instead of an empty list when the workouts cannot be loaded', async ({ page }) => {
  await visit(page, '/history')
  await page.route('**/api/workouts', route => route.fulfill({ status: 500 }))
  await page.getByRole('link', { name: 'Workouts', exact: true }).click()
  await expect(page.getByText('Workouts could not be loaded')).toBeVisible()
  await expect(page.getByText('No workouts yet')).toHaveCount(0)
  await page.unroute('**/api/workouts')
  await page.getByRole('button', { name: 'Try again', exact: true }).click()
  await expect(page.getByRole('heading', { level: 2, name: MIX_NAME })).toBeVisible()
  await expectAccessible(page)
})
