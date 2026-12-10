import { describe, expect, it } from 'vitest'
import { EXERCISES } from '../exercises'
import { workoutPlanSchema } from '../workout/schema'
import type { CustomExercise } from '../workout/types'
import { coachModelOutputJsonSchema, coachModelOutputSchema, MAX_COACH_ROUTINES_FREE, MAX_COACH_ROUTINES_PRO, offeredExercises, parseCoachOutput, programTag } from './plan'
import type { CoachModelOutput, CoachPlanResult, PlanConstraints } from './plan'

type ModelRoutine = CoachModelOutput['routines'][number]
type ModelItem = ModelRoutine['items'][number]

const customExercises: CustomExercise[] = [{ id: '1', name: 'Farmer carry', mode: 'time' }]
const free: PlanConstraints = { scope: 'routine', isPro: false, maxRoutines: 1, catalogKeys: offeredExercises('none').map(({ key }) => key), customExercises }
// A Pro account asking for a program for every day of the week.
const pro: PlanConstraints = { ...free, isPro: true, maxRoutines: MAX_COACH_ROUTINES_PRO, scope: 'plan' }

const reps = (key: string, targetReps = 10): ModelItem => ({ exercise: { type: 'catalog', key }, mode: 'reps', durationSeconds: null, targetReps, restSeconds: 30 })
const time = (key: string, durationSeconds = 30): ModelItem => ({ exercise: { type: 'catalog', key }, mode: 'time', durationSeconds, targetReps: null, restSeconds: 30 })
const routine = (items: ModelItem[], patch: Partial<ModelRoutine> = {}): ModelRoutine => ({ name: ' Full body ', rounds: 3, roundBreakSeconds: 0, items, tags: [], ...patch })
const answer = (...routines: ModelRoutine[]): CoachModelOutput => ({ routines, note: ' Stay consistent. ' })

const problemsOf = (raw: unknown, constraints: PlanConstraints = free): string[] => {
  const result: CoachPlanResult = parseCoachOutput(raw, constraints)
  return result.ok ? [] : [...result.problems]
}

describe('coachModelOutputSchema', () => {
  // Strict JSON output asks for every field to be required and no other field to be possible.
  const objectsOf = (node: unknown): Record<string, unknown>[] => {
    if (Array.isArray(node)) return node.flatMap(objectsOf)
    if (typeof node !== 'object' || node === null) return []
    return [node as Record<string, unknown>, ...Object.values(node).flatMap(objectsOf)]
  }

  it('becomes a strict JSON schema that names every catalogue key', () => {
    const json = coachModelOutputJsonSchema()
    const objects = objectsOf(json)
    const typed = objects.filter(object => object.type === 'object')
    expect(typed.length).toBeGreaterThan(3)
    for (const object of typed) {
      const properties = object.properties as Record<string, unknown>
      expect(object.additionalProperties, JSON.stringify(object)).toBe(false)
      expect([...(object.required as string[])].sort()).toEqual(Object.keys(properties).sort())
    }
    // Strict output takes types, enums and `anyOf`: no draft header, no numeric bounds, no `oneOf`.
    const keys = new Set(objects.flatMap(Object.keys))
    for (const key of ['$schema', 'minimum', 'maximum', 'oneOf']) expect(keys.has(key)).toBe(false)
    expect(objects).toContainEqual(expect.objectContaining({ anyOf: expect.arrayContaining([{ type: 'integer' }, { type: 'null' }]) }))
    expect(objects).toContainEqual(expect.objectContaining({ enum: expect.arrayContaining(EXERCISES.map(({ key }) => key)) }))
    for (const type of ['catalog', 'custom']) expect(objects).toContainEqual(expect.objectContaining({ const: type }))
    expect(objects).toContainEqual(expect.objectContaining({ minItems: 1, maxItems: MAX_COACH_ROUTINES_PRO }))
  })

  it('takes null for the unused number and leaves limits to the rules', () => {
    expect(coachModelOutputSchema.safeParse(answer(routine([reps('squat')]))).success).toBe(true)
    expect(coachModelOutputSchema.safeParse({ routines: [], note: '' }).success).toBe(false)
    // Four exercises and both numbers filled in are a matter for `parseCoachOutput`.
    expect(coachModelOutputSchema.safeParse(answer(routine([reps('squat'), time('plank'), reps('crunch'), { ...time('plank'), targetReps: 10 }]))).success).toBe(true)
    expect(coachModelOutputSchema.safeParse({ ...answer(routine([reps('squat')])), extra: true }).success).toBe(false)
    expect(coachModelOutputSchema.safeParse({ routines: [{ ...routine([reps('squat')]), tempo: 'fast' }], note: '' }).success).toBe(false)
  })
})

describe('parseCoachOutput', () => {
  it('turns a valid answer into routines that POST /api/workouts takes, with the note trimmed', () => {
    const result = parseCoachOutput(answer(routine([reps('squat'), time('plank')], { tags: [' Legs ', 'Home'] })), free)
    expect(result).toEqual({
      ok: true,
      plan: {
        note: 'Stay consistent.',
        routines: [{
          name: 'Full body',
          rounds: 3,
          roundBreakSeconds: 0,
          tags: ['Legs', 'Home'],
          items: [
            { exercise: { type: 'catalog', key: 'squat' }, mode: 'reps', durationSeconds: undefined, targetReps: 10, restSeconds: 30 },
            { exercise: { type: 'catalog', key: 'plank' }, mode: 'time', durationSeconds: 30, targetReps: undefined, restSeconds: 30 }
          ]
        }]
      }
    })
    // zod treats an explicit undefined exactly like a missing key, so the plan passes the workout schema.
    expect(workoutPlanSchema.safeParse(result.ok ? result.plan.routines[0] : null).success).toBe(true)
  })

  it('only accepts catalogue exercises that were offered, in their listed mode', () => {
    expect(problemsOf(answer(routine([{ ...reps('squat'), exercise: { type: 'catalog', key: 'squat-thrust' } }])))).toEqual(['routines.0.items.0.exercise.key: is not one of the offered keys'])
    // A pull-up needs a bar, and this account has no equipment.
    expect(problemsOf(answer(routine([reps('pull-up')])))).toEqual([expect.stringContaining('"pull-up" is not in the offered catalogue')])
    expect(problemsOf(answer(routine([time('squat')])))).toEqual(['routine 1, exercise 1: "squat" is a reps exercise and must use mode "reps"'])
    expect(problemsOf(answer(routine([reps('pull-up')])), { ...free, catalogKeys: offeredExercises('basic').map(({ key }) => key) })).toEqual([])
  })

  it('accepts a custom exercise only when the user saved that name, in its saved mode', () => {
    const custom = (name: string, mode: 'time' | 'reps' = 'time'): ModelItem => ({ exercise: { type: 'custom', name }, mode, durationSeconds: 30, targetReps: null, restSeconds: 30 })
    expect(problemsOf(answer(routine([custom('Farmer carry')])))).toEqual([])
    expect(problemsOf(answer(routine([custom(' farmer carry ')])))).toEqual(['routine 1, exercise 1: "farmer carry" is not one of the user\'s saved exercises'])
    expect(problemsOf(answer(routine([custom('Farmer carry', 'reps')])))).toEqual(['routine 1, exercise 1: "Farmer carry" is a time exercise and must use mode "time"'])
    expect(problemsOf(answer(routine([custom('Burpees')])), { ...free, customExercises: [] })).toEqual([expect.stringContaining('"Burpees" is not one of the user\'s saved exercises')])
  })

  it('wants a duration for a timed exercise and a count for a rep exercise', () => {
    expect(problemsOf(answer(routine([{ ...time('plank'), durationSeconds: null }, { ...reps('squat'), targetReps: null }])))).toEqual([
      'routine 1, exercise 1: a "time" exercise needs durationSeconds',
      'routine 1, exercise 2: a "reps" exercise needs targetReps'
    ])
    // The ranges of a saved routine: a second under 3600, a repetition under 1000, and nothing negative.
    expect(problemsOf(answer(routine([{ ...time('plank'), durationSeconds: 3601 }, { ...reps('squat'), targetReps: 1001 }, { ...reps('push-up'), restSeconds: -1 }], { roundBreakSeconds: 3601 })))).toEqual([
      'routine 1: roundBreakSeconds must be between 0 and 3600',
      'routine 1, exercise 1: durationSeconds must be between 1 and 3600',
      'routine 1, exercise 2: targetReps must be between 1 and 1000',
      'routine 1, exercise 3: restSeconds must be between 0 and 3600'
    ])
    expect(problemsOf(answer(routine([reps('squat')], { name: 'x'.repeat(81) })))).toEqual(['routine 1: the name must have 1 to 80 characters'])
    expect(problemsOf(answer(routine([reps('squat')], { tags: ['a', 'A'] })))).toEqual(['routine 1: tags must be at most 5 different names of 1 to 30 characters'])
    expect(problemsOf(answer(routine([reps('squat')], { tags: ['1', '2', '3', '4', '5', '6'] })))).toEqual([expect.stringContaining('tags must be at most 5')])
  })

  it('holds a free account to 3 exercises, 3 rounds and its spare routines', () => {
    const four = [reps('squat'), reps('push-up'), time('plank'), time('crab-walk')]
    expect(problemsOf(answer(routine(four)), free)).toEqual(['routine 1: items must hold between 1 and 3 exercises'])
    expect(problemsOf(answer(routine([reps('squat')], { rounds: 4 })), free)).toEqual(['routine 1: rounds must be between 1 and 3'])
    expect(problemsOf(answer(routine([reps('squat')]), routine([time('plank')])), free)).toEqual(['the answer may hold at most 1 routine'])
    expect(problemsOf(answer(routine([reps('squat')]), routine([time('plank')])), { ...free, maxRoutines: 2 })).toEqual([])
  })

  it('caps an answer at 3 routines on a free account and 7 on Pro, whatever the request allows', () => {
    const program = (count: number): CoachModelOutput => answer(...Array.from({ length: count }, (_, index) => routine([reps('squat')], { name: `Day ${index + 1}`, tags: ['Program'] })))
    expect(problemsOf(program(MAX_COACH_ROUTINES_PRO), pro)).toEqual([])
    // Seven days a week do not lift the free plan's cap.
    const freeWeek = { ...pro, isPro: false }
    expect(problemsOf(program(MAX_COACH_ROUTINES_FREE), freeWeek)).toEqual([])
    expect(problemsOf(program(4), freeWeek)).toEqual(['the answer may hold at most 3 routines'])
    // The schema takes the most any plan allows; a larger answer never reaches the rules.
    expect(coachModelOutputSchema.safeParse(program(MAX_COACH_ROUTINES_PRO)).success).toBe(true)
    expect(problemsOf(program(MAX_COACH_ROUTINES_PRO + 1), pro)).toEqual(['routines: has too many items'])
  })

  it('lets Pro go up to the app maximums', () => {
    const lift = { ...pro, scope: 'routine' as const }
    const ten = Array.from({ length: 10 }, (_, index) => (index % 2 === 0 ? reps('squat', 12) : time('plank', 45)))
    expect(problemsOf(answer(routine(ten, { rounds: 10 })), lift)).toEqual([])
    expect(problemsOf(answer(routine(ten)), { ...lift, isPro: false })).toEqual(['routine 1: items must hold between 1 and 3 exercises'])
    expect(problemsOf(answer(routine([reps('squat')], { rounds: 51 })), lift)).toEqual(['routine 1: rounds must be between 1 and 50'])
  })

  it('asks a program for one tag that every routine repeats', () => {
    const legs = routine([reps('squat')], { name: 'Legs', tags: ['Hypertrophy 3x/week'] })
    const push = routine([reps('push-up')], { name: 'Push', tags: ['hypertrophy 3X/WEEK', 'Upper body'] })
    const result = parseCoachOutput(answer(legs, push), pro)
    expect(result.ok).toBe(true)
    if (result.ok) expect(programTag(result.plan.routines)).toBe('Hypertrophy 3x/week')
    expect(problemsOf(answer(legs, routine([time('plank')], { name: 'Core', tags: ['Core'] })), pro)).toEqual(['a program needs one tag that every routine repeats in "tags"'])
    // A single routine is never asked for a tag.
    expect(problemsOf(answer(routine([reps('squat')], { name: 'Legs', tags: [] })), pro)).toEqual([])
  })

  it('reports a malformed answer by the model\'s own field names', () => {
    expect(problemsOf({ routines: [{ name: 'x', rounds: 3, roundBreakSeconds: 0, tags: [], items: [{ exercise: { type: 'catalog', key: 'squat' }, mode: 'reps', durationSeconds: null, targetReps: 10 }] }], note: 5 })).toEqual([
      'routines.0.items.0.restSeconds: has the wrong type',
      'note: has the wrong type'
    ])
    expect(problemsOf('no json here')).toEqual(['output: has the wrong type'])
  })
})

describe('offeredExercises', () => {
  it('offers the whole catalogue except the equipment category to someone without equipment', () => {
    const keys = offeredExercises('none').map(({ key }) => key)
    expect(keys).toHaveLength(92)
    expect(keys).not.toContain('pull-up')
    expect(keys).not.toContain('biceps-curl')
    expect(offeredExercises('basic')).toHaveLength(103)
    expect(offeredExercises('gym')).toHaveLength(103)
  })
})

describe('programTag', () => {
  it('is undefined without a routine or without a shared tag', () => {
    expect(programTag([])).toBeUndefined()
    expect(programTag([{ name: 'a', rounds: 1, roundBreakSeconds: 0, items: [], tags: [] }])).toBeUndefined()
  })
})
