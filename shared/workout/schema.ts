import { z } from 'zod'
import { EXERCISE_MODES } from '../exercises'

// Messages are translation keys: they are resolved where they are displayed (client forms and toasts).
export const MAX_NAME_LENGTH = 80
export const MAX_ROUNDS = 50
export const MAX_ITEMS = 50
export const MAX_SECONDS = 3600
export const MAX_REPS = 1000

export const exerciseRefSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('catalog'), key: z.string().min(1, 'errors.pickExercise').max(60) }),
  z.strictObject({ type: z.literal('custom'), name: z.string().trim().min(1, 'errors.exerciseNameRequired').max(MAX_NAME_LENGTH) })
])

const workoutItemSchema = z.strictObject({
  exercise: exerciseRefSchema,
  mode: z.enum(EXERCISE_MODES),
  durationSeconds: z.number().int().min(1).max(MAX_SECONDS).optional(),
  targetReps: z.number().int().min(1).max(MAX_REPS).optional(),
  restSeconds: z.number().int().min(0).max(MAX_SECONDS)
})

export const workoutPlanSchema = z.strictObject({
  name: z.string().trim().min(1, 'errors.workoutNameRequired').max(MAX_NAME_LENGTH),
  rounds: z.number().int().min(1).max(MAX_ROUNDS),
  roundBreakSeconds: z.number().int().min(0).max(MAX_SECONDS),
  items: z.array(workoutItemSchema).min(1, 'errors.exerciseRequired').max(MAX_ITEMS)
})

export const workoutSessionSchema = z.strictObject({
  workoutId: z.uuid().nullable(),
  workoutName: z.string().min(1).max(MAX_NAME_LENGTH),
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime().nullable(),
  completedRounds: z.number().int().min(0).max(MAX_ROUNDS)
})
