import { DEFAULT_EXERCISES } from '../exercises'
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

// A catalogue exercise is named by its translation key; a custom one carries its own name.
export const exerciseName = (item: WorkoutItem, translate: (key: string) => string): string => {
  const { exercise } = item
  return exercise.type === 'custom' ? exercise.name : translate(`exercises.${exercise.key}.name`)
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

// An estimate only: the player never times a rep step.
export const SECONDS_PER_REP = 3
// Reps have no length to be proportional to, so they take this fixed share of a strip.
export const UNTIMED_WEIGHT = 20

const estimateStepSeconds = (step: TimelineStep): number => {
  if (step.kind === 'exercise' && step.durationSeconds === undefined) return (step.item?.targetReps ?? DEFAULT_EXERCISES.reps) * SECONDS_PER_REP
  return step.durationSeconds ?? 0
}

export const estimateDurationSeconds = (plan: WorkoutPlan): number => {
  return buildTimeline(plan).reduce((total, step) => total + estimateStepSeconds(step), 0)
}
