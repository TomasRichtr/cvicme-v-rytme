import { expect, type Locator, type Page } from '@playwright/test'
import type { Workout } from '../shared/workout/types'
import { MIX_NAME, MIX_TAG, REPS_NAME, REPS_TAG, routineId } from './support/account'
import { expectAccessible, expectMinTarget } from './support/a11y'
import { expectCentered } from './support/centered'
import { test, visit } from './support/fixtures'
import { expectNoHorizontalOverflow, PHONE_WIDTHS } from './support/phone'

const filters = (page: Page): Locator => page.getByRole('group', { name: 'Filter by tag' })

// More tags than a phone shows at once, on a routine that exists for the list only.
const TAG_NAMES = ['Legs', 'Upper body push', 'Upper body pull', 'Core', 'Cardio', 'Mobility', 'Balance', 'With equipment', 'Short', 'Long', 'Outdoor', 'At home']
const manyTags = (): Workout => ({
  id: '5f1d7b2a-6f4e-4b0e-9a5b-2f3c1d0e9a8b',
  name: 'Many tags',
  rounds: 1,
  roundBreakSeconds: 0,
  createdAt: '2026-01-01T09:00:00.000Z',
  updatedAt: '2026-01-01T09:00:00.000Z',
  tags: TAG_NAMES.map((name, index) => ({ id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`, name })),
  items: [{ exercise: { type: 'catalog', key: 'plank' }, mode: 'time', durationSeconds: 30, restSeconds: 0 }]
})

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
  await expectCentered(page.getByRole('button', { name: /theme$|^Account menu$/ }))
  await expectCentered(page.getByRole('link', { name: /^Switch to/ }))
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

test('filters the list by tag and keeps the filter in the URL', async ({ page }) => {
  await visit(page, '/')
  const chips = filters(page).getByRole('button')
  await expect(chips.first()).toHaveAccessibleName(/^All/)
  await expectMinTarget(chips.first(), 44)
  await expectCentered(chips)
  // Each card carries its tags as badges.
  await expect(page.getByText(REPS_TAG, { exact: true }).first()).toBeVisible()

  await filters(page).getByRole('button', { name: new RegExp(`^${REPS_TAG}`) }).click()
  await expect(page.getByRole('heading', { level: 2, name: REPS_NAME })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: MIX_NAME })).toHaveCount(0)
  expect(new URL(page.url()).searchParams.get('tag'), 'the URL carries the tag').toBe(REPS_TAG)
  await expect(filters(page).getByRole('button', { name: new RegExp(`^${REPS_TAG}`) })).toHaveAttribute('aria-pressed', 'true')

  // A fresh load of such a URL, as from a bookmark or a relaunch, keeps the filter.
  await visit(page, `/?tag=${encodeURIComponent(MIX_TAG)}`)
  await expect(page.getByRole('heading', { level: 2, name: MIX_NAME })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: REPS_NAME })).toHaveCount(0)

  // A tag no routine uses any more explains the empty list and offers the way back.
  await visit(page, '/?tag=No%20such%20tag')
  await expect(page.getByText('No workouts with this tag')).toBeVisible()
  await page.getByRole('button', { name: 'Show all workouts' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { level: 2, name: REPS_NAME })).toBeVisible()
  await expectAccessible(page)
})

test('scrolls the tag chips sideways on phones without widening the page', async ({ page }) => {
  test.skip(!test.info().project.name.startsWith('mobile'), 'phones only')
  await page.route('**/api/workouts', route => route.fulfill({ json: [manyTags()] }))
  await page.route('**/api/tags', route => route.fulfill({ json: manyTags().tags }))
  // More chips than a phone shows at once stay in one scrollable row.
  const expectRowToScroll = async (row: Locator, label: string): Promise<void> => {
    await expect(row).toBeVisible()
    for (const width of PHONE_WIDTHS) {
      await page.setViewportSize({ width, height: 844 })
      expect(await row.evaluate(element => element.scrollWidth > element.clientWidth), `${width}px: the ${label} chips overflow their row`).toBe(true)
      await expectNoHorizontalOverflow(page)
    }
  }
  await visit(page, '/history')
  await page.getByRole('link', { name: 'Workouts', exact: true }).click()
  await expectRowToScroll(filters(page), 'filter')
  // The builder offers every known tag as a chip; its editor column must not grow to fit them.
  await page.getByRole('link', { name: 'New workout', exact: true }).click()
  await expectRowToScroll(page.getByRole('group', { name: 'Your tags' }), 'suggested')
  await expectAccessible(page)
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
