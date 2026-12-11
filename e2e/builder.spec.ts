import { expect } from '@playwright/test'
import type { Workout } from '../shared/workout/types'
import { BUILDER_NAME, MIX_TAG, removeRoutine, removeSavedExercise, REPS_TAG, TAGGED_NAME } from './support/account'
import { expectAccessible, expectHoverColourInside, expectMinTarget } from './support/a11y'
import { expectCentered } from './support/centered'
import { test, visit } from './support/fixtures'
import { withSpareRoutine } from './support/spareRoutine'

// One per project: the projects share an account and run in parallel.
const savedExerciseName = (): string => `E2E saved exercise ${test.info().project.name}`

// Also frees the spare routine and the saved exercise when a run was killed. Tests of a file run in parallel, so the
// lock keeps this cleanup from deleting a routine another test is saving at the same moment, and only the test that
// created the saved exercise removes it. A routine lives on until the cleanup of its test, a moment after that test
// released the lock, so each test takes back the slot from the other's routine before it saves.
test.afterEach(async ({ request }) => {
  await withSpareRoutine(async () => {
    await removeRoutine(request, BUILDER_NAME)
    await removeRoutine(request, TAGGED_NAME)
  })
  if (test.info().title.includes('saved exercise')) await removeSavedExercise(request, savedExerciseName())
})

test('saves a routine', async ({ page, request }) => {
  await visit(page, '/workouts/new')
  await expect(page.getByRole('heading', { level: 1, name: 'New workout' })).toBeVisible()
  // Icon-only row buttons centre their icon, the others icon and label.
  await expectCentered(page.getByRole('button', { name: /^(Move up|Move down|Remove exercise|My exercises|Add exercise|Save workout)$/ }))
  // Nuxt UI tops-aligns a card option's label, which shows once it is stretched to 44 px.
  await expectCentered(page.getByRole('radiogroup').locator('[data-slot="item"]'))
  await expectAccessible(page)

  await withSpareRoutine(async () => {
    await removeRoutine(request, TAGGED_NAME)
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

test('tags a routine and shows the tags on the list', async ({ page, request }) => {
  await visit(page, '/workouts/new')
  const input = page.getByLabel('Tags', { exact: true })
  // An accepted tag empties the field, a refused one keeps its text.
  const typeTag = async (name: string): Promise<void> => {
    await input.fill(name)
    await input.press('Enter')
  }
  await typeTag('legs')
  await expect(input).toHaveValue('')
  await typeTag('Upper body')
  await expect(input).toHaveValue('')
  // The account's other tags are one tap away.
  await page.getByRole('button', { name: `Add tag ${REPS_TAG}` }).click()
  await expect(page.getByText(REPS_TAG, { exact: true })).toBeVisible()

  // A sixth tag is refused: the text stays and the field says why.
  await typeTag(MIX_TAG)
  await expect(input).toHaveValue('')
  await typeTag('fifth')
  await expect(input).toHaveValue('')
  await typeTag('sixth')
  await expect(page.getByText('A workout can have at most 5 tags.')).toBeVisible()
  await expect(input).toHaveValue('sixth')
  const remove = page.getByRole('button', { name: 'fifth', exact: true })
  await expectMinTarget(remove, 44)
  await expectCentered(remove)
  // Its 44 px target is taller than its chip: only the chip's part of it shows the hover colour.
  await expectHoverColourInside(remove, remove.locator('..'))
  await remove.click()
  await expect(page.getByText('fifth', { exact: true })).toHaveCount(0)
  await expect(page.getByText('A workout can have at most 5 tags.')).toHaveCount(0)
  await expectAccessible(page)

  // Tags count as a change: leaving asks first, and saving afterwards goes straight to the list.
  await page.getByRole('link', { name: 'Back to workouts' }).click()
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Discard your changes?' })).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeHidden()

  await withSpareRoutine(async () => {
    await removeRoutine(request, BUILDER_NAME)
    await page.getByLabel('Name', { exact: true }).fill(TAGGED_NAME)
    await page.getByRole('button', { name: 'Save workout' }).click()
    await expect(page.getByRole('heading', { level: 2, name: TAGGED_NAME })).toBeVisible()
    // The card carries its tags as badges.
    for (const name of ['legs', 'Upper body', REPS_TAG, MIX_TAG]) await expect(page.getByText(name, { exact: true }).first()).toBeVisible()
    const saved = ((await (await request.get('/api/workouts')).json()) as Workout[]).find(({ name }) => name === TAGGED_NAME)
    expect(saved?.tags.map(({ name }) => name)).toEqual(['Core', 'Full body', 'Upper body', 'legs'])
    await expectAccessible(page)
    await removeRoutine(request, TAGGED_NAME)
  })
})

test('focuses the first invalid field and estimates a routine without timed exercises', async ({ page }) => {
  await visit(page, '/workouts/new')
  // A repetition is estimated at 3 seconds: the default routine is 10 + 3 rounds × 10 repetitions × 3 seconds.
  await expect(page.getByText('1 min 40 s').filter({ visible: true })).toBeVisible()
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
  const search = sheet.getByPlaceholder('Search exercises')
  const selected = sheet.locator('button[aria-current="true"]')
  await selected.evaluate(button => button.scrollIntoView({ block: 'start' }))
  const checkmark = await selected.locator(':scope > :last-child').boundingBox()
  if (!checkmark) throw new Error('The selected exercise has no visible checkmark')
  await page.mouse.click(checkmark.x + checkmark.width / 2, checkmark.y + checkmark.height / 2)
  await expect(search).toBeFocused()
  await search.fill('squat')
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
  // Scroll the disclosure chevron under the pinned estimate and check which element covers it.
  const summary = page.locator('aside > [data-slot="root"]').filter({ hasText: 'Estimated total' })
  const targetY = await summary.evaluate(card => parseFloat(getComputedStyle(card).top) + card.clientHeight / 2)
  const chevron = page.getByRole('button', { name: 'My exercises', exact: true }).locator('[data-slot="leadingIcon"]')
  await chevron.evaluate((icon, y) => window.scrollBy(0, icon.getBoundingClientRect().top + icon.clientHeight / 2 - y), targetY)
  const box = await chevron.boundingBox()
  if (!box) throw new Error('My exercises chevron is missing')
  expect(await summary.evaluate((card, { x, y, width, height }) =>
    card.contains(document.elementFromPoint(x + width / 2, y + height / 2)), box)).toBe(true)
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
