import { EXERCISES, EXERCISE_MODES, getExercise } from '../exercises'
import type { Exercise } from '../exercises'
import { getPlanLimits, MAX_NAME_LENGTH, MAX_REPS, MAX_SECONDS, tagNamesSchema } from '../workout/schema'
import type { CustomExercise, WorkoutItem, WorkoutPlanInput } from '../workout/types'
import { z } from 'zod'
import { COACH_NOTE_MAX_LENGTH } from './schema'
import type { CoachEquipment, CoachScope } from './schema'

type PlanLimits = ReturnType<typeof getPlanLimits>

// What the user receives: routines ready for `POST /api/workouts`, and a sentence or two from the model.
export type CoachPlan = Readonly<{ routines: readonly WorkoutPlanInput[], note: string }>

// What an answer may use and how much it may hold. `parseCoachOutput` holds every answer to it.
export type PlanConstraints = Readonly<{
  scope: CoachScope
  isPro: boolean
  // What the request allows before the plan's cap (`maxCoachRoutines`): one routine per training day for a program, and what a free account can still save.
  maxRoutines: number
  // The catalogue keys the model was offered.
  catalogKeys: readonly string[]
  customExercises: readonly CustomExercise[]
}>

export type CoachPlanResult = Readonly<{ ok: true, plan: CoachPlan }> | Readonly<{ ok: false, problems: readonly string[] }>

const CATALOG_KEYS = EXERCISES.map(({ key }) => key) as [string, ...string[]]

// Without equipment nothing from "With equipment" is offered. The basic set (a pull-up bar, bands, dumbbells) reaches the whole catalogue.
export const offeredExercises = (equipment: CoachEquipment): readonly Exercise[] => (equipment === 'none' ? EXERCISES.filter(({ category }) => category !== 'equipment') : EXERCISES)

// The most routines one answer may hold: three on the free plan, and on Pro one per training day.
export const MAX_COACH_ROUTINES_FREE = 3
export const MAX_COACH_ROUTINES_PRO = 7
export const maxCoachRoutines = (isPro: boolean): number => (isPro ? MAX_COACH_ROUTINES_PRO : MAX_COACH_ROUTINES_FREE)

// The shape the model fills in. Every field is required or nullable, as strict JSON output demands. Ranges, limits and
// catalogue rules are left to `parseCoachOutput`, which can tell the model what to fix.
const modelExerciseSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('catalog'), key: z.enum(CATALOG_KEYS) }),
  z.strictObject({ type: z.literal('custom'), name: z.string() })
])

const modelItemSchema = z.strictObject({
  exercise: modelExerciseSchema,
  mode: z.enum(EXERCISE_MODES),
  durationSeconds: z.number().int().nullable(),
  targetReps: z.number().int().nullable(),
  restSeconds: z.number().int()
})

const modelRoutineSchema = z.strictObject({
  name: z.string(),
  rounds: z.number().int(),
  roundBreakSeconds: z.number().int(),
  items: z.array(modelItemSchema).min(1),
  tags: z.array(z.string())
})

export const coachModelOutputSchema = z.strictObject({
  routines: z.array(modelRoutineSchema).min(1).max(MAX_COACH_ROUTINES_PRO),
  note: z.string()
})

export type CoachModelOutput = z.infer<typeof coachModelOutputSchema>

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

// Strict JSON output takes types, enums and object unions, nothing else: the draft header and the safe-integer bounds zod
// adds go, and the `oneOf` of a discriminated union becomes the `anyOf` every provider accepts (its branches exclude each other).
const cleanJsonSchema = (node: unknown): unknown => {
  if (Array.isArray(node)) return node.map(cleanJsonSchema)
  if (!isRecord(node)) return node
  return Object.fromEntries(Object.entries(node).filter(([key]) => !['$schema', 'minimum', 'maximum'].includes(key)).map(([key, value]) => [key === 'oneOf' ? 'anyOf' : key, cleanJsonSchema(value)]))
}

// Sent to the model as its response format: the same shape, with every catalogue key as an enum.
export const coachModelOutputJsonSchema = (): Record<string, unknown> => {
  const schema = cleanJsonSchema(z.toJSONSchema(coachModelOutputSchema, { target: 'draft-7', io: 'input' }))
  return isRecord(schema) ? schema : {}
}

type ModelRoutine = CoachModelOutput['routines'][number]
type ModelItem = ModelRoutine['items'][number]

const sameTag = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase()

// The program tag: the first tag of the first routine that every routine repeats, whatever its case.
export const programTag = (routines: readonly WorkoutPlanInput[]): string | undefined => {
  const [first] = routines
  return first?.tags.find(tag => routines.every(({ tags }) => tags.some(name => sameTag(name, tag))))
}

const isBetween = (value: number, min: number, max: number): boolean => value >= min && value <= max

const counted = (noun: string, count: number): string => `${count} ${noun}${count === 1 ? '' : 's'}`

// An exercise must come from what was offered, in the mode it was listed with.
const exerciseProblem = (item: ModelItem, constraints: PlanConstraints): string | null => {
  const { exercise, mode } = item
  if (exercise.type === 'custom') {
    const name = exercise.name.trim()
    const saved = constraints.customExercises.find(candidate => candidate.name === name)
    if (!saved) return `"${name}" is not one of the user's saved exercises`
    return mode === saved.mode ? null : `"${name}" is a ${saved.mode} exercise and must use mode "${saved.mode}"`
  }
  const catalog = getExercise(exercise.key)
  if (!catalog || !constraints.catalogKeys.includes(exercise.key)) return `"${exercise.key}" is not in the offered catalogue`
  return mode === catalog.mode ? null : `"${exercise.key}" is a ${catalog.mode} exercise and must use mode "${catalog.mode}"`
}

// A timed exercise is timed and a rep exercise is counted; every number stays inside the ranges of a saved routine.
const itemProblem = (item: ModelItem, constraints: PlanConstraints): string | null => {
  const field = item.mode === 'time' ? 'durationSeconds' : 'targetReps'
  const value = item.mode === 'time' ? item.durationSeconds : item.targetReps
  const max = item.mode === 'time' ? MAX_SECONDS : MAX_REPS
  // The exercise comes first: a wrong mode also gives the wrong number.
  const problem = exerciseProblem(item, constraints)
  if (problem) return problem
  if (value === null) return `a "${item.mode}" exercise needs ${field}`
  if (!isBetween(value, 1, max)) return `${field} must be between 1 and ${max}`
  if (!isBetween(item.restSeconds, 0, MAX_SECONDS)) return `restSeconds must be between 0 and ${MAX_SECONDS}`
  return null
}

// The same rules as a routine saved through the builder, with the plan's limits for the rounds and the exercises.
const routineProblems = (routine: ModelRoutine, index: number, constraints: PlanConstraints, limits: PlanLimits): string[] => {
  const at = `routine ${index + 1}`
  const name = routine.name.trim()
  const problems: string[] = []
  if (!isBetween(name.length, 1, MAX_NAME_LENGTH)) problems.push(`${at}: the name must have 1 to ${MAX_NAME_LENGTH} characters`)
  if (!isBetween(routine.rounds, 1, limits.maxRounds)) problems.push(`${at}: rounds must be between 1 and ${limits.maxRounds}`)
  if (!isBetween(routine.items.length, 1, limits.maxItems)) problems.push(`${at}: items must hold between 1 and ${limits.maxItems} exercises`)
  if (!isBetween(routine.roundBreakSeconds, 0, MAX_SECONDS)) problems.push(`${at}: roundBreakSeconds must be between 0 and ${MAX_SECONDS}`)
  if (!tagNamesSchema.safeParse(routine.tags).success) problems.push(`${at}: tags must be at most 5 different names of 1 to 30 characters`)
  routine.items.forEach((item, itemIndex) => {
    const problem = itemProblem(item, constraints)
    if (problem) problems.push(`${at}, exercise ${itemIndex + 1}: ${problem}`)
  })
  return problems
}

const toWorkoutItem = ({ exercise, mode, durationSeconds, targetReps, restSeconds }: ModelItem): WorkoutItem => ({
  exercise: exercise.type === 'custom' ? { type: 'custom', name: exercise.name.trim() } : exercise,
  mode,
  durationSeconds: mode === 'time' ? (durationSeconds ?? undefined) : undefined,
  targetReps: mode === 'reps' ? (targetReps ?? undefined) : undefined,
  restSeconds
})

const toPlanInput = ({ name, rounds, roundBreakSeconds, items, tags }: ModelRoutine): WorkoutPlanInput => ({
  name: name.trim(),
  rounds,
  roundBreakSeconds,
  items: items.map(toWorkoutItem),
  tags: tags.map(tag => tag.trim())
})

// The model's own field names, so it sees where to look. The schema's messages would quote every catalogue key.
const ISSUE_HINTS: Record<string, string> = {
  invalid_type: 'has the wrong type',
  invalid_value: 'is not one of the offered keys',
  too_small: 'has too few items',
  too_big: 'has too many items',
  unrecognized_keys: 'has fields the schema does not allow'
}

const shapeProblems = (error: z.ZodError): string[] => error.issues.map(({ path, code }) => `${path.map(String).join('.') || 'output'}: ${ISSUE_HINTS[code] ?? code}`)

// An answer becomes a plan only when it breaks no rule: the free plan's limits, the catalogue offered, the saved exercises.
export const parseCoachOutput = (raw: unknown, constraints: PlanConstraints): CoachPlanResult => {
  const parsed = coachModelOutputSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, problems: shapeProblems(parsed.error) }
  const limits = getPlanLimits(constraints.isPro)
  const modelRoutines = parsed.data.routines
  const problems = modelRoutines.flatMap((routine, index) => routineProblems(routine, index, constraints, limits))
  // The plan's cap holds whatever the request promised.
  const maxRoutines = Math.min(maxCoachRoutines(constraints.isPro), constraints.maxRoutines)
  if (modelRoutines.length > maxRoutines) problems.unshift(`the answer may hold at most ${counted('routine', maxRoutines)}`)
  const routines = modelRoutines.map(toPlanInput)
  // Routines of a program share one tag, so the list can show them together; a lone routine needs none.
  if (constraints.scope === 'plan' && routines.length > 1 && !programTag(routines)) problems.push('a program needs one tag that every routine repeats in "tags"')
  if (problems.length > 0) return { ok: false, problems }
  return { ok: true, plan: { routines, note: parsed.data.note.trim().slice(0, COACH_NOTE_MAX_LENGTH) } }
}
