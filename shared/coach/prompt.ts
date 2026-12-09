import { EXERCISE_CATEGORIES } from '../exercises'
import { getPlanLimits, MAX_TAGS_PER_WORKOUT } from '../workout/schema'
import { SECONDS_PER_REP } from '../workout/timeline'
import type { CustomExercise } from '../workout/types'
import { maxCoachRoutines, offeredExercises } from './plan'
import type { CoachEquipment, CoachForm, CoachLocale } from './schema'

// `notes` are the knowledge files that apply to the form, in order: the rules first.
export type CoachPromptInput = Readonly<{
  form: CoachForm
  locale: CoachLocale
  isPro: boolean
  maxRoutines: number
  notes: readonly string[]
  customExercises: readonly CustomExercise[]
}>

export type CoachPrompt = Readonly<{ system: string, user: string }>

const EQUIPMENT: Readonly<Record<CoachEquipment, string>> = {
  none: 'none, bodyweight only',
  basic: 'a pull-up bar, bands and dumbbells',
  gym: 'a gym with machines and free weights'
}

const section = (title: string, lines: readonly string[]): string => [`## ${title}`, ...lines].join('\n')

// Stable text first: what every request of this shape shares comes before the user's own answers.
const systemSections = ({ form, notes, customExercises }: CoachPromptInput): string[] => [
  ...notes,
  section('Offered catalogue', [
    'Each line: key | mode | category.',
    ...offeredExercises(form.equipment).map(({ key, mode, category }) => `- ${key} | ${mode} | ${EXERCISE_CATEGORIES[category]}`)
  ]),
  section('Saved exercises', ['Each line: name | mode.', ...(customExercises.length === 0 ? ['(none)'] : customExercises.map(({ name, mode }) => `- ${name} | ${mode}`))])
]

const userSections = (input: CoachPromptInput): string[] => {
  const { form, isPro, locale } = input
  const { maxRounds, maxItems } = getPlanLimits(isPro)
  const limitations = form.limitations.filter(limitation => limitation !== 'none')
  return [
    section('Limits for this plan', [
      `- Account: ${isPro ? 'Pro' : 'free plan'}`,
      `- Routines in the answer: ${form.scope === 'routine' ? 'exactly 1' : `1 to ${Math.min(maxCoachRoutines(isPro), input.maxRoutines)}`}`,
      `- Each routine: 1 to ${maxItems} exercises, 1 to ${maxRounds} rounds, 0 to ${MAX_TAGS_PER_WORKOUT} tags`
    ]),
    section('The request', [
      `- Goal: ${form.goal}`,
      `- Level: ${form.level}`,
      `- Days per week: ${form.daysPerWeek}`,
      `- Session length: ${form.sessionMinutes} minutes`,
      `- Sizing a routine to the session length: count a rep exercise as ${SECONDS_PER_REP} seconds per rep`,
      `- Equipment: ${EQUIPMENT[form.equipment]}`,
      `- Limitations: ${limitations.length === 0 ? 'none' : `${limitations.join(', ')} (follow the notes on limitations)`}`,
      `- Scope: ${form.scope === 'routine' ? 'one routine' : 'a program of routines that share one program tag'}`,
      `- Language of routine names, tags and the note: ${locale === 'cs' ? 'Czech' : 'English'}`
    ])
  ]
}

export const buildCoachPrompt = (input: CoachPromptInput): CoachPrompt => ({ system: systemSections(input).join('\n\n'), user: userSections(input).join('\n\n') })
