import { getExercise } from '#shared/exercises'
import type { CoachForm, CoachLocale } from '#shared/coach/schema'
import { maxCoachRoutines } from '#shared/coach/plan'
import type { CoachModelOutput } from '#shared/coach/plan'
import { getPlanLimits } from '#shared/workout/schema'

type ModelItem = CoachModelOutput['routines'][number]['items'][number]

// Plain bodyweight movements by goal, each in its catalogue mode, so a fake plan passes every check a real one does.
const BY_GOAL: Readonly<Record<CoachForm['goal'], readonly string[]>> = {
  'build-muscle': ['squat', 'push-up', 'plank'],
  'lose-fat': ['jumping-jack', 'high-knees', 'mountain-climber'],
  'endurance': ['jog-in-place', 'shadow-boxing', 'plank'],
  'strength': ['squat', 'push-up', 'superman'],
  'mobility': ['cat-cow', 'arm-circles', 'leg-swings']
}

const COPY = {
  en: { routine: 'Coach routine', tag: 'Coach program', note: 'A plain plan to start with. Add a repetition or five seconds a week.' },
  cs: { routine: 'Trénink od trenéra', tag: 'Program od trenéra', note: 'Jednoduchý plán pro začátek. Každý týden přidejte opakování nebo pět sekund.' }
} as const

// Stands in for the model on the dev server (`x-coach-mock`): the same answer every time, built from the form and the limits.
export const fakeCoachOutput = (form: CoachForm, isPro: boolean, maxRoutines: number, locale: CoachLocale): CoachModelOutput => {
  const copy = COPY[locale]
  const { maxRounds, maxItems } = getPlanLimits(isPro)
  const count = Math.max(1, Math.min(form.scope === 'routine' ? 1 : maxCoachRoutines(isPro), maxRoutines, form.daysPerWeek))
  const items = (BY_GOAL[form.goal] ?? []).slice(0, maxItems).map((key): ModelItem => {
    const mode = getExercise(key)?.mode ?? 'time'
    return { exercise: { type: 'catalog', key }, mode, durationSeconds: mode === 'time' ? 30 : null, targetReps: mode === 'reps' ? 10 : null, restSeconds: 20 }
  })
  const routines = Array.from({ length: count }, (_, index) => ({
    name: count === 1 ? copy.routine : `${copy.routine} ${index + 1}`,
    rounds: Math.min(3, maxRounds),
    roundBreakSeconds: 30,
    items,
    tags: form.scope === 'plan' ? [copy.tag] : []
  }))
  return { routines, note: copy.note }
}
