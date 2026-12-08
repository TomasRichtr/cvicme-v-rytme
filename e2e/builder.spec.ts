import { expect } from '@playwright/test'
import { BUILDER_NAME, removeRoutine } from './support/account'
import { expectAccessible } from './support/a11y'
import { test, visit } from './support/fixtures'
import { withSpareRoutine } from './support/spareRoutine'

// Also frees the spare routine when a save itself failed.
test.afterEach(async ({ request }) => {
  await removeRoutine(request, BUILDER_NAME)
})

test('saves a routine', async ({ page }) => {
  await visit(page, '/workouts/new')
  await expect(page.getByRole('heading', { level: 1, name: 'New workout' })).toBeVisible()
  await expectAccessible(page)

  await withSpareRoutine(async () => {
    await page.getByLabel('Name', { exact: true }).fill(BUILDER_NAME)
    await page.getByRole('button', { name: 'Save workout' }).click()
    await expect(page.getByRole('heading', { level: 2, name: BUILDER_NAME })).toBeVisible()
  })
  await expectAccessible(page)
})
