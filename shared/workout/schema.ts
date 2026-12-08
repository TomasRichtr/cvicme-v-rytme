import type { WorkoutPlan } from './types'
import { z } from 'zod'
import { EXERCISE_MODES } from '../exercises'

// Messages are translation keys: they are resolved where they are displayed (client forms and toasts).
export const MAX_NAME_LENGTH = 80
export const MAX_ROUNDS = 50
export const MAX_ITEMS = 50
export const MAX_SECONDS = 3600
export const MAX_REPS = 1000
export const FREE_MAX_ROUNDS = 3
export const FREE_MAX_ITEMS = 3
export const FREE_MAX_WORKOUTS = 3
export const MAX_CUSTOM_EXERCISE_NAME_LENGTH = 60
export const MAX_CUSTOM_EXERCISES = 50
export const MAX_TAG_LENGTH = 30
export const MAX_TAGS_PER_WORKOUT = 5
export const FREE_MAX_TAGS = 10
export const MAX_TAGS = 50

export const exerciseRefSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('catalog'), key: z.string().min(1, 'errors.pickExercise').max(60) }),
  z.strictObject({ type: z.literal('custom'), name: z.string().trim().min(1, 'errors.exerciseNameRequired').max(MAX_NAME_LENGTH) })
])

export const customExerciseSchema = z.strictObject({
  name: z.string().trim().min(1, 'errors.exerciseNameRequired').max(MAX_CUSTOM_EXERCISE_NAME_LENGTH, 'errors.customExerciseNameTooLong'),
  mode: z.enum(EXERCISE_MODES)
})

// One routine never carries two spellings of the same tag.
const hasUniqueTags = (names: string[]): boolean => new Set(names.map(name => name.toLowerCase())).size === names.length

export const tagNamesSchema = z.array(z.string().trim().min(1, 'errors.tagRequired').max(MAX_TAG_LENGTH, 'errors.tagTooLong'))
  .max(MAX_TAGS_PER_WORKOUT, 'errors.maxTagsPerWorkout')
  .refine(hasUniqueTags, 'errors.tagDuplicate')

const workoutItemSchema = z.strictObject({
  exercise: exerciseRefSchema,
  mode: z.enum(EXERCISE_MODES),
  durationSeconds: z.number().int().min(1).max(MAX_SECONDS).optional(),
  targetReps: z.number().int().min(1).max(MAX_REPS).optional(),
  restSeconds: z.number().int().min(0).max(MAX_SECONDS)
})

type PlanLimits = { maxRounds: number, maxItems: number }
type StoredPlan = Pick<WorkoutPlan, 'rounds' | 'items'>

const workoutPlanSchemaFor = (limits: PlanLimits, tooLarge?: { rounds: string, items: string }) => z.strictObject({
  name: z.string().trim().min(1, 'errors.workoutNameRequired').max(MAX_NAME_LENGTH),
  rounds: z.number().int().min(1).max(limits.maxRounds, tooLarge?.rounds),
  roundBreakSeconds: z.number().int().min(0).max(MAX_SECONDS),
  items: z.array(workoutItemSchema).min(1, 'errors.exerciseRequired').max(limits.maxItems, tooLarge?.items),
  tags: tagNamesSchema.default(() => [])
})

export const workoutPlanSchema = workoutPlanSchemaFor({ maxRounds: MAX_ROUNDS, maxItems: MAX_ITEMS })

// A routine saved before the free plan keeps its size, so it is capped by what it already has.
export const getPlanLimits = (isPro: boolean, stored?: StoredPlan): PlanLimits => {
  if (isPro) return { maxRounds: MAX_ROUNDS, maxItems: MAX_ITEMS }
  return { maxRounds: Math.max(FREE_MAX_ROUNDS, stored?.rounds ?? 0), maxItems: Math.max(FREE_MAX_ITEMS, stored?.items.length ?? 0) }
}

export const freeWorkoutPlanSchema = (stored?: StoredPlan): ReturnType<typeof workoutPlanSchemaFor> => workoutPlanSchemaFor(getPlanLimits(false, stored), { rounds: 'errors.freeMaxRounds', items: 'errors.freeMaxItems' })

export const workoutSessionSchema = z.strictObject({
  workoutId: z.uuid().nullable(),
  workoutName: z.string().min(1).max(MAX_NAME_LENGTH),
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime().nullable(),
  completedRounds: z.number().int().min(0).max(MAX_ROUNDS)
})
