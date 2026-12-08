import { expect } from '@playwright/test'
import { BUILDER_NAME, removeRoutine, removeSavedExercise } from './support/account'
import { expectAccessible, expectMinTarget } from './support/a11y'
import { expectCentered } from './support/centered'
import { test, visit } from './support/fixtures'
import { withSpareRoutine } from './support/spareRoutine'

// One per project: the projects share an account and run in parallel.
const savedExerciseName = (): string => `E2E saved exercise ${test.info().project.name}`

// Also frees the spare routine and the saved exercise when a run was killed. Tests of a file run in parallel, so the
// lock keeps this cleanup from deleting the routine that "saves a routine" is saving at the same moment, and only the
// test that created the saved exercise removes it.
test.afterEach(async ({ request }) => {
  await withSpareRoutine(() => removeRoutine(request, BUILDER_NAME))
  if (test.info().title.includes('saved exercise')) await removeSavedExercise(request, savedExerciseName())
})

test('saves a routine', async ({ page }) => {
  await visit(page, '/workouts/new')
  await expect(page.getByRole('heading', { level: 1, name: 'New workout' })).toBeVisible()
  // Icon-only row buttons centre their icon, the others icon and label.
  await expectCentered(page.getByRole('button', { name: /^(Move up|Move down|Remove exercise|My exercises|Add exercise|Save workout)$/ }))
  // Nuxt UI tops-aligns a card option's label, which shows once it is stretched to 44 px.
  await expectCentered(page.getByRole('radiogroup').locator('[data-slot="item"]'))
  await expectAccessible(page)

  await withSpareRoutine(async () => {
    await page.getByLabel('Name', { exact: true }).fill(BUILDER_NAME)
    // The save is held back a moment to see the button's busy state.
    await page.route('**/api/workouts', async (route) => {
      if (route.request().method() === 'POST') await new Promise(resolve => setTimeout(resolve, 800))
      await route.continue()
    })
    await page.getByRole('button', { name: 'Save workout' }).click()
    await expect(page.getByRole('button', { name: 'Saving…' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: BUILDER_NAME })).toBeVisible()
  })
  await expectAccessible(page)
})

test('focuses the first invalid field and reports a routine without timed exercises', async ({ page }) => {
  await visit(page, '/workouts/new')
  await expect(page.getByText('No timed exercises').filter({ visible: true })).toBeVisible()
  await page.getByRole('button', { name: 'Save workout' }).click()
  await expect(page.getByText('Give your workout a name')).toBeVisible()
  await expect(page.getByLabel('Name', { exact: true })).toBeFocused()
  await page.getByText('Timed', { exact: true }).click()
  await expect(page.getByText(/^\d+ min/).filter({ visible: true })).toBeVisible()
})

test('guards unsaved changes when leaving', async ({ page }) => {
  await visit(page, '/workouts/new')
  await page.getByLabel('Name', { exact: true }).fill('Unsaved routine')
  await page.getByRole('link', { name: 'Workouts', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: 'Discard your changes?' })).toBeVisible()
  await expectAccessible(page)
  for (const button of await dialog.getByRole('button').all()) await expectMinTarget(button, 44)
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page).toHaveURL(/\/workouts\/new$/)
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Unsaved routine')

  await page.getByRole('link', { name: 'Workouts', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Discard changes' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('picks an exercise from a bottom sheet on phones', async ({ page }) => {
  test.skip(!test.info().project.name.startsWith('mobile'), 'phones only')
  await visit(page, '/workouts/new')
  const trigger = page.getByLabel('Exercise', { exact: true })
  await expect(trigger).toHaveText('Push-up')
  await trigger.click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByRole('heading', { name: 'Exercise' })).toBeVisible()
  // The sheet opens with the keyboard closed: the search is not focused.
  await expect(sheet.getByPlaceholder('Search exercises')).not.toBeFocused()
  await expectAccessible(page)
  for (const option of await sheet.getByRole('button').all()) await expectMinTarget(option, 44)
  await sheet.getByPlaceholder('Search exercises').fill('squat')
  await sheet.getByRole('button', { name: 'Squat Reps', exact: true }).click()
  await expect(sheet).toBeHidden()
  await expect(trigger).toHaveText('Squat')
})

test('edits beside the summary and "My exercises" on desktop', async ({ page }) => {
  test.skip(!test.info().project.name.startsWith('desktop'), 'desktop only')
  await visit(page, '/workouts/new')
  const editor = await page.getByLabel('Name', { exact: true }).boundingBox()
  const aside = await page.locator('aside').boundingBox()
  expect(editor).not.toBeNull()
  expect(aside).not.toBeNull()
  if (editor && aside) expect(aside.x, 'summary starts right of the editor').toBeGreaterThan(editor.x + editor.width)
  const save = page.locator('aside').getByRole('button', { name: 'Save workout' })
  await expect(save).toBeVisible()
  await expectCentered(save)
  // The summary stays in view while the editor scrolls.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect(save).toBeInViewport()
})

test('centres the delete button of a saved exercise', async ({ page, request }) => {
  await request.post('/api/custom-exercises', { data: { name: savedExerciseName(), mode: 'time' } })
  await visit(page, '/workouts/new')
  await page.getByRole('button', { name: 'My exercises', exact: true }).click()
  const remove = page.getByRole('listitem').filter({ hasText: savedExerciseName() }).getByRole('button', { name: 'Delete saved exercise' })
  await expect(remove).toBeVisible()
  await expectCentered(remove)
})
