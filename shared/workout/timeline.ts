import { getExercise } from '../exercises'
import type { WorkoutItem, WorkoutPlan } from './types'

const PREPARE_SECONDS = 10
export const COUNTDOWN_SECONDS = 5

type TimelineStepKind = 'prepare' | 'exercise' | 'rest' | 'roundBreak'

export type TimelineStep = Readonly<{
  kind: TimelineStepKind
  round: number
  item?: WorkoutItem
  durationSeconds?: number
}>

export const exerciseName = (item: WorkoutItem): string => {
  const { exercise } = item
  if (exercise.type === 'custom') return exercise.name
  return getExercise(exercise.key)?.name ?? exercise.key
}

export const buildTimeline = (plan: WorkoutPlan): TimelineStep[] => {
  const steps: TimelineStep[] = [{ kind: 'prepare', round: 0, durationSeconds: PREPARE_SECONDS }]
  for (let round = 1; round <= plan.rounds; round += 1) {
    plan.items.forEach((item, index) => {
      const isLastItem = index === plan.items.length - 1
      const isLastRound = round === plan.rounds
      steps.push({ kind: 'exercise', round, item, durationSeconds: item.mode === 'time' ? item.durationSeconds : undefined })
      if (isLastItem && isLastRound) return
      const rest = isLastItem
        ? { kind: 'roundBreak' as const, durationSeconds: plan.roundBreakSeconds }
        : { kind: 'rest' as const, durationSeconds: item.restSeconds }
      if (rest.durationSeconds > 0) steps.push({ ...rest, round, item })
    })
  }
  return steps
}

export const estimateDurationSeconds = (plan: WorkoutPlan): number => {
  return buildTimeline(plan).reduce((total, step) => total + (step.durationSeconds ?? 0), 0)
}
