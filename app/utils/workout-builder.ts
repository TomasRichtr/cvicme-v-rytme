import type { RadioGroupItem, SelectItem } from '@nuxt/ui'
import { z } from 'zod'
import { DEFAULT_EXERCISES, EXERCISE_CATEGORIES, EXERCISE_MODES, EXERCISES, getExercise } from '#shared/exercises'
import type { ExerciseCategory, ExerciseMode } from '#shared/exercises'
import { exerciseRefSchema, MAX_NAME_LENGTH, MAX_REPS, MAX_ROUNDS, MAX_SECONDS } from '#shared/workout/schema'
import type { ExerciseRef, WorkoutItem, WorkoutPlan } from '#shared/workout/types'
import type { Translate } from '~/utils/format'

export const CUSTOM_EXERCISE_KEY = 'custom'
export const DEFAULT_ROUNDS = 3

const DEFAULT_EXERCISE_REF: ExerciseRef = { type: 'catalog', key: 'push-up' }
const DEFAULT_REST_SECONDS = 60

const wholeNumberSchema = (minimum: number, maximum: number): z.ZodNumber => z.number('errors.numberRequired').int('errors.wholeNumber').min(minimum, 'errors.numberTooSmall').max(maximum, 'errors.numberTooLarge')

export const draftItemSchema = z.object({
  id: z.string(),
  exercise: exerciseRefSchema,
  mode: z.enum(EXERCISE_MODES),
  durationSeconds: wholeNumberSchema(1, MAX_SECONDS),
  targetReps: wholeNumberSchema(1, MAX_REPS),
  restSeconds: wholeNumberSchema(0, MAX_SECONDS)
})

export const draftPlanSchema = z.object({
  name: z.string().trim().min(1, 'errors.workoutNameRequired').max(MAX_NAME_LENGTH),
  rounds: wholeNumberSchema(1, MAX_ROUNDS),
  roundBreakSeconds: wholeNumberSchema(0, MAX_SECONDS),
  items: z.array(draftItemSchema).min(1, 'errors.exerciseRequired')
})

// Draft numbers are nullable because UInputNumber emits null when cleared.
export type DraftItem = { id: string, exercise: ExerciseRef, mode: ExerciseMode, durationSeconds: number | null, targetReps: number | null, restSeconds: number | null }
export type DraftPlan = { name: string, rounds: number | null, roundBreakSeconds: number | null, items: DraftItem[] }

const toCategoryOptions = (category: ExerciseCategory, t: Translate): SelectItem[] => [
  { type: 'label', label: t(`exercises.categories.${category}`) },
  ...EXERCISES.filter(exercise => exercise.category === category).map(({ key, mode }) => ({ label: t(`exercises.${key}.name`), value: key, description: t(`builder.mode.${mode}`) }))
]

export const exerciseOptions = (t: Translate): SelectItem[][] => [
  [{ type: 'label', label: t('exercises.custom') }, { label: t('exercises.customOption'), value: CUSTOM_EXERCISE_KEY, icon: 'i-lucide-pen-line' }],
  ...(Object.keys(EXERCISE_CATEGORIES) as ExerciseCategory[]).map(category => toCategoryOptions(category, t))
]

export const modeOptions = (t: Translate): RadioGroupItem[] => [{ label: t('builder.mode.timed'), value: 'time' }, { label: t('builder.mode.reps'), value: 'reps' }]

export const exercisePatchFor = (option: unknown): Partial<DraftItem> => {
  if (typeof option !== 'string') return {}
  const exercise = getExercise(option)
  if (!exercise) return { exercise: { type: 'custom', name: '' } }
  return { exercise: { type: 'catalog', key: option }, mode: exercise.mode }
}

export const createDraftItem = (item?: WorkoutItem): DraftItem => ({
  id: crypto.randomUUID(),
  exercise: item?.exercise ?? DEFAULT_EXERCISE_REF,
  mode: item?.mode ?? 'reps',
  durationSeconds: item?.durationSeconds ?? DEFAULT_EXERCISES.timeSeconds,
  targetReps: item?.targetReps ?? DEFAULT_EXERCISES.reps,
  restSeconds: item?.restSeconds ?? DEFAULT_REST_SECONDS
})

const toWorkoutItem = ({ exercise, mode, durationSeconds, targetReps, restSeconds }: DraftItem): WorkoutItem => {
  if (mode === 'time') return { exercise, mode, durationSeconds: durationSeconds ?? DEFAULT_EXERCISES.timeSeconds, restSeconds: restSeconds ?? 0 }
  return { exercise, mode, targetReps: targetReps ?? DEFAULT_EXERCISES.reps, restSeconds: restSeconds ?? 0 }
}

export const toWorkoutPlan = ({ name, rounds, roundBreakSeconds, items }: DraftPlan): WorkoutPlan => ({ name: name.trim(), rounds: rounds ?? DEFAULT_ROUNDS, roundBreakSeconds: roundBreakSeconds ?? 0, items: items.map(toWorkoutItem) })
