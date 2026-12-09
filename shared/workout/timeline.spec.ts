import { describe, expect, it } from 'vitest'
import { buildTimeline, estimateDurationSeconds } from './timeline'
import type { WorkoutItem, WorkoutPlan } from './types'

const plank: WorkoutItem = { exercise: { type: 'catalog', key: 'plank' }, mode: 'time', durationSeconds: 30, restSeconds: 60 }
const pushUps: WorkoutItem = { exercise: { type: 'custom', name: 'Push-ups' }, mode: 'reps', targetReps: 20, restSeconds: 60 }
const curl: WorkoutItem = { exercise: { type: 'catalog', key: 'biceps-curl' }, mode: 'time', durationSeconds: 30, restSeconds: 0 }

const examplePlan: WorkoutPlan = { name: 'Example', rounds: 5, roundBreakSeconds: 120, items: [plank, pushUps, curl] }

describe('buildTimeline', () => {
  it('lays out the 5-round example with a longer break between rounds', () => {
    const kinds = buildTimeline(examplePlan).map(step => step.kind)
    const round = ['exercise', 'rest', 'exercise', 'rest', 'exercise']
    expect(kinds).toEqual(['prepare', ...Array.from({ length: 4 }, () => [...round, 'roundBreak']).flat(), ...round])
  })

  it('uses the item rest after an exercise and the round break after the last item', () => {
    const steps = buildTimeline(examplePlan)
    expect(steps[2]).toMatchObject({ kind: 'rest', round: 1, durationSeconds: 60 })
    expect(steps[6]).toMatchObject({ kind: 'roundBreak', round: 1, durationSeconds: 120, item: curl })
  })

  it('skips zero-length rests', () => {
    const plan: WorkoutPlan = { ...examplePlan, rounds: 2, roundBreakSeconds: 0, items: [curl, plank] }
    const kinds = buildTimeline(plan).map(step => step.kind)
    expect(kinds).toEqual(['prepare', 'exercise', 'exercise', 'exercise', 'exercise'])
  })

  it('times exercise steps of timed items and leaves reps steps untimed', () => {
    const steps = buildTimeline({ ...examplePlan, items: [pushUps, plank] })
    expect(steps[1]).toMatchObject({ kind: 'exercise', item: pushUps })
    expect(steps[1]?.durationSeconds).toBeUndefined()
    expect(steps[3]).toMatchObject({ kind: 'exercise', item: plank, durationSeconds: 30 })
  })
})

describe('estimateDurationSeconds', () => {
  it('sums timed steps and three seconds a rep, once per round', () => {
    expect(estimateDurationSeconds(examplePlan)).toBe(10 + 5 * (30 + 60 + 20 * 3 + 60 + 30) + 4 * 120)
  })

  it('counts ten crunches as thirty seconds and skips the rest after the last exercise', () => {
    const crunches: WorkoutItem = { exercise: { type: 'catalog', key: 'crunch' }, mode: 'reps', targetReps: 10, restSeconds: 5 }
    expect(estimateDurationSeconds({ ...examplePlan, rounds: 1, roundBreakSeconds: 0, items: [crunches] })).toBe(10 + 10 * 3)
  })
})
