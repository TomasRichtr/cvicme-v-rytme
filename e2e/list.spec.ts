import { expect } from '@playwright/test'
import { MIX_NAME, REPS_NAME } from './support/account'
import { expectAccessible, expectMinTarget } from './support/a11y'
import { test, visit } from './support/fixtures'

test('lists the seeded routines', async ({ page }) => {
  await visit(page, '/')
  await expect(page.getByRole('heading', { level: 1, name: 'Your workouts' })).toBeVisible()
  for (const name of [MIX_NAME, REPS_NAME]) await expect(page.getByRole('heading', { level: 2, name })).toBeVisible()
  // Icon-only buttons render square.
  for (const name of ['Edit workout', 'Delete workout']) {
    for (const control of await page.getByRole('button', { name, exact: true }).all()) await expectMinTarget(control, 44)
  }
  await expectAccessible(page)
})
