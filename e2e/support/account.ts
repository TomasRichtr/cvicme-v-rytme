import { expect, request, type APIRequestContext } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import type { CustomExercise, Workout, WorkoutPlanInput } from '../../shared/workout/types'

export const MIX_NAME = 'Interval mix'
export const REPS_NAME = 'Reps only'
// Each seed carries a tag, so the list always has badges and a filter to show.
export const MIX_TAG = 'Full body'
export const REPS_TAG = 'Core'

// Saved through the builder and deleted again. The free plan allows a single routine besides the two seeds.
export const BUILDER_NAME = 'E2E saved routine'
export const TAGGED_NAME = 'E2E tagged routine'

const SEEDS: WorkoutPlanInput[] = [
  {
    name: MIX_NAME,
    rounds: 2,
    roundBreakSeconds: 15,
    tags: [MIX_TAG],
    items: [
      { exercise: { type: 'catalog', key: 'jumping-jack' }, mode: 'time', durationSeconds: 20, restSeconds: 10 },
      { exercise: { type: 'catalog', key: 'push-up' }, mode: 'reps', targetReps: 10, restSeconds: 10 },
      { exercise: { type: 'catalog', key: 'squat' }, mode: 'time', durationSeconds: 20, restSeconds: 10 }
    ]
  },
  {
    name: REPS_NAME,
    rounds: 1,
    roundBreakSeconds: 0,
    tags: [REPS_TAG],
    items: [
      { exercise: { type: 'catalog', key: 'crunch' }, mode: 'reps', targetReps: 12, restSeconds: 5 },
      { exercise: { type: 'catalog', key: 'plank-shoulder-tap' }, mode: 'reps', targetReps: 10, restSeconds: 0 }
    ]
  }
]

const isSignedIn = async (api: APIRequestContext): Promise<boolean> => {
  const me = (await (await api.get('/api/me')).json()) as { user: unknown }
  return me.user !== null
}

// A throwaway free account with its own routine slots and weekly Coach prompts. Every call signs up once more, so a
// spec that uses it runs in one project only (sign-ups are limited to five in ten minutes per address).
export const freshAccount = async (baseURL: string | undefined): Promise<Awaited<ReturnType<APIRequestContext['storageState']>>> => {
  if (!baseURL) throw new Error('baseURL is not configured')
  const api = await request.newContext({ baseURL })
  await signUp(api, baseURL)
  const state = await api.storageState()
  await api.dispose()
  return state
}

// Signing up starts the session itself, so the 5-sign-ins-a-minute limit is never touched.
const signUp = async (api: APIRequestContext, origin: string): Promise<void> => {
  const credentials = { name: 'Playwright', email: `e2e-${randomUUID()}@example.invalid`, password: randomUUID() }
  const response = await api.post('/api/auth/sign-up/email', { data: credentials, headers: { origin } })
  expect(response.status(), await response.text()).toBe(200)
}

const listWorkouts = async (api: APIRequestContext): Promise<Workout[]> => (await (await api.get('/api/workouts')).json()) as Workout[]

export const routineId = async (api: APIRequestContext, name: string): Promise<string> => {
  const workout = (await listWorkouts(api)).find(candidate => candidate.name === name)
  if (!workout) throw new Error(`Routine "${name}" is not seeded`)
  return workout.id
}

export const removeRoutine = async (api: APIRequestContext, name: string): Promise<void> => {
  for (const { id } of (await listWorkouts(api)).filter(workout => workout.name === name)) await api.delete(`/api/workouts/${id}`)
}

export const removeSavedExercise = async (api: APIRequestContext, name: string): Promise<void> => {
  const exercises = (await (await api.get('/api/custom-exercises')).json()) as CustomExercise[]
  for (const { id } of exercises.filter(exercise => exercise.name === name)) await api.delete(`/api/custom-exercises/${id}`)
}

const sameTags = (linked: Workout['tags'], names: readonly string[]): boolean => linked.length === names.length && names.every(name => linked.some(tag => tag.name === name))

// A seed that lost its tags to an interrupted run is put back as a whole.
const seedWorkouts = async (api: APIRequestContext): Promise<void> => {
  const workouts = await listWorkouts(api)
  await removeRoutine(api, BUILDER_NAME)
  for (const { tags, ...plan } of SEEDS) {
    const existing = workouts.find(workout => workout.name === plan.name)
    if (existing && sameTags(existing.tags, tags)) continue
    const response = existing
      ? await api.put(`/api/workouts/${existing.id}`, { data: { ...plan, tags } })
      : await api.post('/api/workouts', { data: { ...plan, tags } })
    expect(response.status(), await response.text()).toBe(200)
  }
}

// History has something to list before any spec has finished a run.
const seedSession = async (api: APIRequestContext): Promise<void> => {
  if (((await (await api.get('/api/sessions')).json()) as unknown[]).length > 0) return
  const mix = (await listWorkouts(api)).find(({ name }) => name === MIX_NAME)
  const startedAt = Date.now() - 20 * 60_000
  const response = await api.post('/api/sessions', {
    data: { workoutId: mix?.id ?? null, workoutName: MIX_NAME, startedAt: new Date(startedAt).toISOString(), finishedAt: new Date(startedAt + 10 * 60_000).toISOString(), completedRounds: 2 }
  })
  expect(response.status(), await response.text()).toBe(200)
}

export const seedAccount = async (api: APIRequestContext, origin: string): Promise<void> => {
  if (!(await isSignedIn(api))) await signUp(api, origin)
  await seedWorkouts(api)
  await seedSession(api)
}
