import type { RadioGroupItem } from '@nuxt/ui'
import { z } from 'zod'
import { DEFAULT_EXERCISES, EXERCISE_CATEGORIES, EXERCISE_MODES, EXERCISES, getExercise } from '#shared/exercises'
import type { ExerciseCategory, ExerciseMode } from '#shared/exercises'
import { exerciseRefSchema, MAX_NAME_LENGTH, MAX_REPS, MAX_ROUNDS, MAX_SECONDS, tagNamesSchema } from '#shared/workout/schema'
import type { CustomExercise, ExerciseRef, WorkoutItem, WorkoutPlan, WorkoutPlanInput } from '#shared/workout/types'
import type { Translate } from '~/utils/format'

export const CUSTOM_EXERCISE_KEY = 'custom'
export const DEFAULT_ROUNDS = 3

const SAVED_EXERCISE_PREFIX = 'saved:'
const SAVED_EXERCISE_ICON = 'i-lucide-user'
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
  items: z.array(draftItemSchema).min(1, 'errors.exerciseRequired'),
  tags: tagNamesSchema
})

// Draft numbers are nullable because UInputNumber emits null when cleared.
export type DraftItem = { id: string, exercise: ExerciseRef, mode: ExerciseMode, durationSeconds: number | null, targetReps: number | null, restSeconds: number | null }
export type DraftPlan = { name: string, rounds: number | null, roundBreakSeconds: number | null, items: DraftItem[], tags: string[] }

export const exerciseModeLabel = (mode: ExerciseMode, t: Translate): string => t(mode === 'time' ? 'builder.mode.timed' : 'builder.mode.reps')

// Only rests and the countdown would be timed in a routine without a timed exercise, so no total is shown for it.
export const hasTimedSteps = (plan: Pick<WorkoutPlan, 'items'>): boolean => plan.items.some(({ mode }) => mode === 'time')

export type ExerciseOption = { type?: 'label', label?: string, description?: string, icon?: string, value?: string }

const toCategoryOptions = (category: ExerciseCategory, t: Translate): ExerciseOption[] => [
  { type: 'label', label: t(`exercises.categories.${category}`) },
  ...EXERCISES.filter(exercise => exercise.category === category).map(({ key, mode }) => ({ label: t(`exercises.${key}.name`), value: key, description: exerciseModeLabel(mode, t) }))
]

const savedExerciseValue = (id: string): string => `${SAVED_EXERCISE_PREFIX}${id}`

export const savedExerciseIcon = (value: string): string | undefined => (value.startsWith(SAVED_EXERCISE_PREFIX) ? SAVED_EXERCISE_ICON : undefined)

const toSavedOptions = (saved: readonly CustomExercise[], t: Translate): ExerciseOption[] => [
  { type: 'label', label: t('builder.myExercises') },
  ...saved.map(({ id, name, mode }) => ({ label: name, value: savedExerciseValue(id), icon: SAVED_EXERCISE_ICON, description: exerciseModeLabel(mode, t) }))
]

export const exerciseOptions = (saved: readonly CustomExercise[], t: Translate): ExerciseOption[][] => [
  ...(saved.length > 0 ? [toSavedOptions(saved, t)] : []),
  [{ type: 'label', label: t('exercises.custom') }, { label: t('exercises.customOption'), value: CUSTOM_EXERCISE_KEY, icon: 'i-lucide-pen-line' }],
  ...(Object.keys(EXERCISE_CATEGORIES) as ExerciseCategory[]).map(category => toCategoryOptions(category, t))
]

export const modeOptions = (t: Translate): RadioGroupItem[] => [{ label: t('builder.mode.timed'), value: 'time' }, { label: t('builder.mode.reps'), value: 'reps' }]

export const exercisePatchFor = (option: unknown, saved: readonly CustomExercise[]): Partial<DraftItem> => {
  if (typeof option !== 'string') return {}
  const exercise = getExercise(option)
  if (exercise) return { exercise: { type: 'catalog', key: option }, mode: exercise.mode }
  const savedExercise = saved.find(({ id }) => savedExerciseValue(id) === option)
  if (savedExercise) return { exercise: { type: 'custom', name: savedExercise.name }, mode: savedExercise.mode }
  return { exercise: { type: 'custom', name: '' } }
}

// Routines store a custom exercise by name, so a matching name is the same saved exercise.
export const selectedExerciseValue = (exercise: ExerciseRef, saved: readonly CustomExercise[]): string => {
  if (exercise.type === 'catalog') return exercise.key
  const match = saved.find(({ name }) => name === exercise.name.trim())
  return match ? savedExerciseValue(match.id) : CUSTOM_EXERCISE_KEY
}

// Tags ignore case, so one tag is never spelled two ways on a routine or an account.
export const sameTag = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase()

export const hasTag = (tags: readonly string[], name: string): boolean => tags.some(tag => sameTag(tag, name))

export const toTag = (name: string, known: readonly string[]): string => known.find(tag => sameTag(tag, name)) ?? name.trim()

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

export const toWorkoutPlan = ({ name, rounds, roundBreakSeconds, items, tags }: DraftPlan): WorkoutPlanInput => ({ name: name.trim(), rounds: rounds ?? DEFAULT_ROUNDS, roundBreakSeconds: roundBreakSeconds ?? 0, items: items.map(toWorkoutItem), tags })
