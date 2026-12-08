// API smoke for routine tags, against a running app: `npm run smoke:tags` (needs the dev server and its database).
// Account A is the seeded e2e account (its session in `e2e/.auth/user.json`) and is left as it was found; account B is signed up fresh.
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { WorkoutPlanInput } from '../shared/workout/types'

// The dev server of `npm run dev`, as in `playwright.config.ts`.
const DEV = { host: 'localhost', port: 3000 }
const origin = process.env.E2E_BASE_URL ?? `http://${DEV.host}:${DEV.port}`
const SESSION_COOKIE = 'better-auth.session_token'
const SMOKE_NAME = 'Smoke tags routine'
// Mirrors the server's constants, which a plain Node script cannot import.
const MAX_TAGS_PER_WORKOUT = 5
const FREE_MAX_TAGS = 10

type Tag = { id: string, name: string }
type Workout = WorkoutPlanInput & { id: string, tags: Tag[] }
type Reply = { status: number, body: unknown, cookies: string[] }
type Failure = { data?: { code?: string, message?: string } } | null

const call = async (path: string, init: { method?: string, body?: unknown, account?: string } = {}): Promise<Reply> => {
  const { method = 'GET', body, account } = init
  const response = await fetch(`${origin}${path}`, {
    method,
    headers: { origin, ...(account ? { cookie: account } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body)
  })
  const text = await response.text()
  return { status: response.status, body: text ? JSON.parse(text) : null, cookies: response.headers.getSetCookie() }
}

const check = (ok: unknown, label: string): void => {
  if (!ok) throw new Error(`FAILED: ${label}`)
  console.log(`ok    ${label}`)
}

const routine = (name: string, tags: unknown): WorkoutPlanInput => ({
  name,
  rounds: 1,
  roundBreakSeconds: 0,
  tags: tags as string[],
  items: [{ exercise: { type: 'catalog', key: 'plank' }, mode: 'time', durationSeconds: 30, restSeconds: 0 }]
})

const names = (tags: Tag[]): string[] => tags.map(({ name }) => name)
const planOf = ({ name, rounds, roundBreakSeconds, items }: WorkoutPlanInput): WorkoutPlanInput => ({ name, rounds, roundBreakSeconds, items, tags: [] })

const sessionOf = (file: string): string | undefined => {
  const stored = JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8')) as { cookies?: { name: string, value: string }[] }
  return stored.cookies?.find(({ name }) => name === SESSION_COOKIE)?.value
}

const main = async (): Promise<void> => {
  const sessionA = sessionOf('./.auth/user.json')
  if (!sessionA) throw new Error('No stored e2e session: run `npm run test:e2e` once (its session lasts 7 days).')
  const accountA = `${SESSION_COOKIE}=${sessionA}`
  const listA = async (): Promise<Workout[]> => (await call('/api/workouts', { account: accountA })).body as Workout[]
  const tagsA = async (): Promise<Tag[]> => (await call('/api/tags', { account: accountA })).body as Tag[]
  const tagsOfSmoke = async (id: string): Promise<string> => names(((await call(`/api/workouts/${id}`, { account: accountA })).body as Workout | null)?.tags ?? []).join()
  const save = (workout: Workout, tags: unknown): Promise<Reply> => call(`/api/workouts/${workout.id}`, { method: 'PUT', account: accountA, body: { ...planOf(workout), tags } })
  const removeRoutine = async (account: string, name: string): Promise<void> => {
    for (const { id } of ((await call('/api/workouts', { account })).body as Workout[]).filter(workout => workout.name === name)) await call(`/api/workouts/${id}`, { method: 'DELETE', account })
  }

  check(((await call('/api/me', { account: accountA })).body as { user?: unknown } | null)?.user, 'account A (the seeded e2e account) is signed in')
  const before = await listA()
  const mix = before.find(({ name }) => name === 'Interval mix')
  const reps = before.find(({ name }) => name === 'Reps only')
  if (!mix || !reps) throw new Error('The seeded routines "Interval mix" and "Reps only" are missing: run the e2e setup first.')
  const tagsBefore = names(await tagsA())
  // Whatever happens below, the seeds and the spare routine go back to how they were.
  const restore = async (): Promise<void> => {
    await removeRoutine(accountA, SMOKE_NAME)
    await save(mix, names(mix.tags))
    await save(reps, names(reps.tags))
  }

  try {
    await removeRoutine(accountA, SMOKE_NAME)
    const created = await call('/api/workouts', { method: 'POST', account: accountA, body: routine(SMOKE_NAME, ['Legs', 'Upper body']) })
    check(created.status === 200 && names((created.body as Workout | null)?.tags ?? []).join() === 'Legs,Upper body', 'saving with new names creates the tags and returns them with the routine')
    const smoke = (await listA()).find(({ name }) => name === SMOKE_NAME)
    if (!smoke) throw new Error(`The smoke routine was not saved (HTTP ${created.status}: ${JSON.stringify(created.body)})`)
    check(names(await tagsA()).length === tagsBefore.length + 2, 'the account lists both new tags')
    check(await tagsOfSmoke(smoke.id) === 'Legs,Upper body', 'reading one routine includes its tags')

    const merged = await save(smoke, ['legs', 'UPPER BODY'])
    check(merged.status === 200 && names((merged.body as Workout | null)?.tags ?? []).join() === 'Legs,Upper body', 'a name in another case merges into the account\'s tag, whose first spelling is kept')
    check(names(await tagsA()).length === tagsBefore.length + 2, 'merging adds no tag')

    const refused: [unknown, string | undefined][] = [
      [['a', 'b', 'c', 'd', 'e', 'f'], 'errors.maxTagsPerWorkout'],
      [['x'.repeat(31)], 'errors.tagTooLong'],
      [['Legs', 'legs'], 'errors.tagDuplicate'],
      [['   '], 'errors.tagRequired'],
      [[{ id: smoke.tags[0]?.id }], undefined]
    ]
    for (const [tags, message] of refused) {
      const reply = await save(smoke, tags)
      check(reply.status === 400 && (message === undefined || (reply.body as Failure)?.data?.message === message), `a routine with ${JSON.stringify(tags)} gets a 400${message ? ` (${message})` : ''}`)
    }
    check(await tagsOfSmoke(smoke.id) === 'Legs,Upper body', 'a refused save leaves the routine as it was')

    // Fill the seeds up to the account's tag limit, then try one more on the smoke routine.
    const fill = async (seed: Workout): Promise<void> => {
      const room = Math.min(MAX_TAGS_PER_WORKOUT - seed.tags.length, FREE_MAX_TAGS - (await tagsA()).length)
      if (room > 0) await save(seed, [...names(seed.tags), ...Array.from({ length: room }, (_, index) => `smoke ${seed.name} ${index}`)])
    }
    await fill(mix)
    await fill(reps)
    check((await tagsA()).length === FREE_MAX_TAGS, `the free account holds ${FREE_MAX_TAGS} tags`)
    const limited = await save(smoke, ['Legs', 'Upper body', 'smoke one too many'])
    check(limited.status === 403 && (limited.body as Failure)?.data?.code === 'tags_limit', `the ${FREE_MAX_TAGS + 1}th distinct tag of a free account is refused with tags_limit`)
    check((await tagsA()).length === FREE_MAX_TAGS && await tagsOfSmoke(smoke.id) === 'Legs,Upper body', 'the refused save created and changed nothing')
    const traded = await save(smoke, ['Upper body', 'smoke trade'])
    check(traded.status === 200 && (await tagsA()).length === FREE_MAX_TAGS, 'trading one tag for another at the limit is allowed')

    const signedUp = await call('/api/auth/sign-up/email', { method: 'POST', body: { name: 'Smoke', email: `smoke-${randomUUID()}@example.invalid`, password: randomUUID() } })
    const accountB = signedUp.cookies.find(value => value.startsWith(`${SESSION_COOKIE}=`))?.split(';')[0]
    if (!accountB) throw new Error(`Account B could not be signed up (HTTP ${signedUp.status}: ${JSON.stringify(signedUp.body)})`)
    const foreign = await call('/api/workouts', { method: 'POST', account: accountB, body: routine('Foreign routine', ['legs']) })
    const legsOfB = (foreign.body as Workout | null)?.tags?.[0]
    check(foreign.status === 200 && legsOfB !== undefined && !(await tagsA()).some(({ id }) => id === legsOfB.id), 'another account gets a tag of its own for the same name')
    check(names((await call('/api/tags', { account: accountB })).body as Tag[]).join() === 'legs', 'that account sees its one tag only')
    const upperBody = (await tagsA()).find(({ name }) => name === 'Upper body')
    const byId = await call('/api/workouts', { method: 'POST', account: accountB, body: routine('Foreign by id', [{ id: upperBody?.id }]) })
    check(byId.status === 400, 'tags travel by name only: another account cannot link a foreign tag by its id')
    check((await call(`/api/workouts/${smoke.id}`, { account: accountB })).status === 404, 'another account cannot read the routine')
    check((await call(`/api/workouts/${smoke.id}`, { method: 'PUT', account: accountB, body: routine(SMOKE_NAME, ['Upper body']) })).status === 404, 'another account cannot change the routine')

    // Removing the last routine that uses a tag deletes the tag.
    await save(reps, [...names(reps.tags), 'Upper body'])
    await call(`/api/workouts/${smoke.id}`, { method: 'DELETE', account: accountA })
    const afterDelete = names(await tagsA())
    check(afterDelete.includes('Upper body') && !afterDelete.includes('smoke trade'), 'a tag another routine still uses survives; one nobody uses goes with its last routine')
  } finally {
    await restore()
  }
  check(names(await tagsA()).sort().join() === tagsBefore.toSorted().join(), 'the account is left as it was found')
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
