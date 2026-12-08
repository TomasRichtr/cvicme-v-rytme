import { expect, request as requestFactory, type APIResponse, type Locator, type Page } from '@playwright/test'
import type { CoachPlan } from '../shared/coach/plan'
import { FREE_COACH_PROMPTS_PER_WEEK } from '../shared/coach/schema'
import type { CoachForm } from '../shared/coach/schema'
import type { Workout, WorkoutPlanInput } from '../shared/workout/types'
import { freshAccount, removeRoutine } from './support/account'
import { expectAccessible, expectMinTarget } from './support/a11y'
import { expectCentered } from './support/centered'
import { coachApi, coachPlan, coachStatus, COACH_MOCK, COACH_NAME, COACH_TAG } from './support/coach'
import { test, visit } from './support/fixtures'
import { expectNoHorizontalOverflow, PHONE_WIDTHS } from './support/phone'
import { withSpareRoutine } from './support/spareRoutine'

// The Coach page and API never reach a real model in the suite: the page specs answer both Coach routes themselves,
// and the weekly-cap spec asks the dev server for its deterministic fake (`COACH_MOCK`).

type Failure = { data?: { code?: string } }
type Status = { enabled: boolean, remaining: number | null }

const FORM: CoachForm = { goal: 'build-muscle', level: 'beginner', daysPerWeek: 3, sessionMinutes: 30, equipment: 'none', limitations: ['none'], scope: 'routine' }

const create = (page: Page): Locator => page.getByRole('button', { name: 'Create my plan' })
// Every option cell of the form: radio cards and checkbox cells.
const cells = (page: Page): Locator => page.locator('form [data-slot="item"]')
const usedUp = (page: Page): Locator => page.getByText(`Free plan: all ${FREE_COACH_PROMPTS_PER_WEEK} Coach plans for this week are used.`)

// Nothing tapped on the phone is smaller than 44 px, and every label sits centred in its cell.
const expectCellsToMeasure = async (page: Page): Promise<void> => {
  for (const cell of await cells(page).all()) await expectMinTarget(cell, 44)
  await expectCentered(cells(page))
}

test.afterEach(async ({ request }) => {
  await withSpareRoutine(async () => removeRoutine(request, COACH_NAME))
})

test('builds a routine with the Coach and saves it to the list', async ({ page, request }) => {
  const status = coachStatus(true, FREE_COACH_PROMPTS_PER_WEEK)
  await page.route('**/api/coach/status', route => route.fulfill({ json: status }))
  // The plan waits a moment, so the busy state is there to be seen.
  await page.route('**/api/coach/plan', async (route) => {
    await new Promise(resolve => setTimeout(resolve, 800))
    await route.fulfill({ json: coachPlan() })
  })

  await visit(page, '/')
  const coach = page.getByRole('link', { name: 'Coach', exact: true })
  await expectMinTarget(coach, 44)
  await expectCentered(coach)
  if (test.info().project.name.startsWith('mobile')) {
    // Phones: a full-width row under "New workout", the screen's one solid button.
    const [row, primary] = await Promise.all([coach.boundingBox(), page.getByRole('link', { name: 'New workout', exact: true }).boundingBox()])
    expect(row && primary && Math.abs(row.width - primary.width) <= 1 && row.y > primary.y, 'the Coach action is a full-width row under "New workout"').toBe(true)
  }
  await expectAccessible(page)

  await coach.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Coach' })).toBeVisible()
  await expect(page.getByText(`Free plan: ${FREE_COACH_PROMPTS_PER_WEEK} Coach plans left this week.`)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Upgrade to Pro' })).toHaveAttribute('href', '/upgrade')
  await expect(page.getByRole('radio', { name: 'Build muscle', exact: true })).toBeChecked()

  // A radio card is tapped on its label: its dot is hidden.
  await page.getByText('Lose fat', { exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Lose fat', exact: true })).toBeChecked()
  await page.getByText('45 min', { exact: true }).click()
  await expect(page.getByRole('radio', { name: '45 min', exact: true })).toBeChecked()
  await page.getByText('A program of 1–3 routines', { exact: true }).click()
  await expect(page.getByRole('radio', { name: 'A program of 1–3 routines', exact: true })).toBeChecked()
  // "None" gives way to a ticked category and comes back with the last unticked one.
  await page.getByRole('checkbox', { name: 'Wrist', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'None', exact: true })).not.toBeChecked()
  await page.getByRole('checkbox', { name: 'Wrist', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'None', exact: true })).toBeChecked()
  await expectCellsToMeasure(page)
  for (const width of PHONE_WIDTHS) {
    await page.setViewportSize({ width, height: 844 })
    await expectNoHorizontalOverflow(page)
    await expectCellsToMeasure(page)
  }
  await expectAccessible(page)

  // Generation takes seconds: the form gives way to a busy state that says so, and the status is read out.
  await create(page).click()
  await expect(page.getByRole('heading', { name: 'Creating your plan…' })).toBeVisible()
  await expect(page.getByText('The Coach usually needs 10 to 25 seconds.')).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('Creating your plan…')
  await expect(create(page)).toHaveCount(0)

  await expect(page.getByRole('heading', { level: 2, name: COACH_NAME })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('Your plan is ready.')
  await expect(page.getByText('Start gently and add a round in the third week.')).toBeVisible()
  // The exercises are numbered, with their effort and rest in tabular figures.
  await expect(page.getByText('1. Jumping jack', { exact: true })).toBeVisible()
  await expect(page.getByText('2. Squat', { exact: true })).toBeVisible()
  await expect(page.getByText('30 s · rest 15 s', { exact: true })).toBeVisible()
  await expect(page.getByText(COACH_TAG, { exact: true })).toBeVisible()
  // One routine: its card carries the solid button, so there is no "Save all".
  await expect(page.getByRole('button', { name: 'Save all' })).toHaveCount(0)
  const save = page.getByRole('button', { name: 'Save routine' })
  await expectMinTarget(save, 44)
  await expectCentered(page.getByRole('button'))
  await expectAccessible(page)

  // Saving lands on the list, narrowed to the routine's tag.
  await withSpareRoutine(async () => {
    await removeRoutine(request, COACH_NAME)
    await save.click()
    // The router writes a space in the tag as `+`, as it does for the filter chips.
    await expect(page).toHaveURL(/\/\?tag=E2E\+coach$/)
    await expect(page.getByRole('heading', { level: 2, name: COACH_NAME })).toBeVisible()
    await expect(page.getByRole('button', { name: new RegExp(`^${COACH_TAG}`) })).toHaveAttribute('aria-pressed', 'true')
  })
  await expectAccessible(page)
})

test('says when the Coach is not set up, and when the free week is used up', async ({ page }) => {
  let status: Status = coachStatus(false, null)
  await page.route('**/api/coach/status', route => route.fulfill({ json: status }))
  await visit(page, '/coach')
  await expect(page.getByText('Coach is not set up yet')).toBeVisible()
  await expect(page.getByRole('link', { name: 'New workout', exact: true })).toHaveAttribute('href', '/workouts/new')
  await expect(create(page)).toHaveCount(0)
  await expectAccessible(page)

  status = coachStatus(true, 0)
  await visit(page, '/coach')
  await expect(usedUp(page)).toBeVisible()
  await expect(create(page)).toBeDisabled()
  await expectAccessible(page)

  // A model that fails is a toast, and the form stays for another try; the week's count is asked for again.
  await page.route('**/api/coach/plan', route => route.fulfill({ status: 502, json: { statusCode: 502, statusMessage: 'Coach unavailable', message: 'Coach unavailable', data: { code: 'coach_unavailable' } } }))
  status = coachStatus(true, 1)
  await visit(page, '/coach')
  await expect(page.getByText('Free plan: 1 Coach plan left this week.')).toBeVisible()
  status = coachStatus(true, 0)
  await create(page).click()
  await expect(page.getByText('The Coach is not available right now. Please try again.', { exact: true })).toBeVisible()
  await expect(usedUp(page)).toBeVisible()
  await expect(create(page)).toBeDisabled()
  await expectAccessible(page)
})

test('gives a free account three plans a week and none without a routine slot', async ({ page, context, baseURL }) => {
  test.skip(test.info().project.name !== 'desktop-light', 'one project: every run signs up an account for this')
  // A fresh free account: three routine slots and three weekly prompts, whatever the other specs used up. Its session
  // goes to the page and to an API client of its own, so nothing here touches the shared account.
  const account = await freshAccount(baseURL)
  await context.addCookies(account.cookies)
  await page.setExtraHTTPHeaders(COACH_MOCK)
  const api = await requestFactory.newContext({ baseURL, storageState: account })

  const plan = (scope: CoachForm['scope']): Promise<APIResponse> => coachApi(api, 'post', '/api/coach/plan', { ...FORM, scope })
  const status = async (): Promise<Status> => (await coachApi(api, 'get', '/api/coach/status')).json()
  const codeOf = async (response: APIResponse): Promise<string | undefined> => ((await response.json()) as Failure).data?.code
  const filler = (name: string): WorkoutPlanInput => ({ name, rounds: 1, roundBreakSeconds: 0, tags: [], items: [{ exercise: { type: 'catalog', key: 'plank' }, mode: 'time', durationSeconds: 30, restSeconds: 0 }] })
  const saved = async (): Promise<Workout[]> => (await api.get('/api/workouts')).json()

  expect(await status()).toEqual(coachStatus(true, FREE_COACH_PROMPTS_PER_WEEK))

  // No routine slot left: the answer is the list's own limit, and no prompt is spent on it.
  for (const name of ['Slot 1', 'Slot 2', 'Slot 3']) expect((await api.post('/api/workouts', { data: filler(name) })).status()).toBe(200)
  const blocked = await plan('plan')
  expect(blocked.status(), await blocked.text()).toBe(403)
  expect(await codeOf(blocked)).toBe('workouts_limit')
  expect(await status()).toEqual(coachStatus(true, FREE_COACH_PROMPTS_PER_WEEK))

  // One slot left: a program shrinks to the routine the account can still save.
  for (const { id } of (await saved()).slice(2)) expect((await api.delete(`/api/workouts/${id}`)).ok()).toBe(true)
  const first = await plan('plan')
  expect(first.status(), await first.text()).toBe(200)
  expect(((await first.json()) as CoachPlan).routines).toHaveLength(1)
  expect(await status()).toEqual(coachStatus(true, FREE_COACH_PROMPTS_PER_WEEK - 1))
  for (const { id } of await saved()) expect((await api.delete(`/api/workouts/${id}`)).ok()).toBe(true)

  // The page counts along.
  await visit(page, '/coach')
  await expect(page.getByText('Free plan: 2 Coach plans left this week.')).toBeVisible()
  await expect(create(page)).toBeEnabled()
  await expectAccessible(page)

  // Another client uses the week up: the third plan is given, the fourth is refused.
  expect((await plan('routine')).status()).toBe(200)
  expect(await status()).toEqual(coachStatus(true, 1))
  const third = await plan('routine')
  expect(third.status(), await third.text()).toBe(200)
  expect(await status()).toEqual(coachStatus(true, 0))
  const fourth = await plan('routine')
  expect(fourth.status()).toBe(403)
  expect(await codeOf(fourth)).toBe('coach_limit')

  // The page still believes a plan is left: the server refuses, and the page catches up.
  await create(page).click()
  await expect(page.getByText('Free plan: at most 3 Coach plans a week.', { exact: true })).toBeVisible()
  await expect(usedUp(page)).toBeVisible()
  await expect(create(page)).toBeDisabled()
  await expectAccessible(page)
  await api.dispose()
})
