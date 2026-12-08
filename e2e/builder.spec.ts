import { expect } from '@playwright/test'
import { BUILDER_NAME, removeRoutine, removeSavedExercise } from './support/account'
import { expectAccessible } from './support/a11y'
import { expectCentered } from './support/centered'
import { test, visit } from './support/fixtures'
import { withSpareRoutine } from './support/spareRoutine'

// One per project: the projects share an account and run in parallel.
const savedExerciseName = (): string => `E2E saved exercise ${test.info().project.name}`

// Also frees the spare routine and the saved exercise when a run was killed.
test.afterEach(async ({ request }) => {
  await removeRoutine(request, BUILDER_NAME)
  await removeSavedExercise(request, savedExerciseName())
})

test('saves a routine', async ({ page }) => {
  await visit(page, '/workouts/new')
  await expect(page.getByRole('heading', { level: 1, name: 'New workout' })).toBeVisible()
  // Icon-only row buttons centre their icon, the others icon and label.
  await expectCentered(page.getByRole('button', { name: /^(Move up|Move down|Remove exercise|My exercises|Add exercise|Save workout)$/ }))
  await expectAccessible(page)

  await withSpareRoutine(async () => {
    await page.getByLabel('Name', { exact: true }).fill(BUILDER_NAME)
    await page.getByRole('button', { name: 'Save workout' }).click()
    await expect(page.getByRole('heading', { level: 2, name: BUILDER_NAME })).toBeVisible()
  })
  await expectAccessible(page)
})

test('centres the delete button of a saved exercise', async ({ page, request }) => {
  await request.post('/api/custom-exercises', { data: { name: savedExerciseName(), mode: 'time' } })
  await visit(page, '/workouts/new')
  await page.getByRole('button', { name: 'My exercises', exact: true }).click()
  const remove = page.getByRole('listitem').filter({ hasText: savedExerciseName() }).getByRole('button', { name: 'Delete saved exercise' })
  await expect(remove).toBeVisible()
  await expectCentered(remove)
})
