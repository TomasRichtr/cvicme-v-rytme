import { z } from 'zod'

// Free accounts get this many Coach plans in seven days; Pro has no limit.
export const FREE_COACH_PROMPTS_PER_WEEK = 3
// A program holds at most this many routines.
export const COACH_MAX_ROUTINES = 3
// The note is one or two sentences; anything longer from the model is cut.
export const COACH_NOTE_MAX_LENGTH = 500

export const COACH_GOALS = ['build-muscle', 'lose-fat', 'endurance', 'strength', 'mobility'] as const
export const COACH_LEVELS = ['beginner', 'intermediate', 'advanced'] as const
export const COACH_SESSION_MINUTES = [15, 20, 30, 45, 60] as const
export const COACH_EQUIPMENT = ['none', 'basic', 'gym'] as const
export const COACH_LIMITATIONS = ['knee', 'lower-back', 'shoulder', 'wrist', 'ankle'] as const
// "none" answers the question with no limitation and never stands beside a category.
export const COACH_LIMITATION_OPTIONS = [...COACH_LIMITATIONS, 'none'] as const
export const COACH_SCOPES = ['routine', 'plan'] as const
// The interface languages the model writes routine names and the note in.
export const COACH_LOCALES = ['en', 'cs'] as const

export type CoachGoal = (typeof COACH_GOALS)[number]
export type CoachLevel = (typeof COACH_LEVELS)[number]
export type CoachSessionMinutes = (typeof COACH_SESSION_MINUTES)[number]
export type CoachEquipment = (typeof COACH_EQUIPMENT)[number]
export type CoachLimitation = (typeof COACH_LIMITATION_OPTIONS)[number]
export type CoachScope = (typeof COACH_SCOPES)[number]
export type CoachLocale = (typeof COACH_LOCALES)[number]

const hasNoLimitationBesideCategory = (limitations: readonly CoachLimitation[]): boolean => !limitations.includes('none') || limitations.length === 1

// Only the checkbox answers leave the app for the model: nothing typed by the user is in the form.
export const coachFormSchema = z.strictObject({
  goal: z.enum(COACH_GOALS),
  level: z.enum(COACH_LEVELS),
  daysPerWeek: z.number('errors.numberRequired').int('errors.wholeNumber').min(1, 'errors.numberTooSmall').max(7, 'errors.numberTooLarge'),
  sessionMinutes: z.literal(COACH_SESSION_MINUTES),
  equipment: z.enum(COACH_EQUIPMENT),
  limitations: z.array(z.enum(COACH_LIMITATION_OPTIONS)).refine(hasNoLimitationBesideCategory),
  scope: z.enum(COACH_SCOPES)
})

export type CoachForm = z.infer<typeof coachFormSchema>

// What the form shows before it is touched: a beginner who trains three times a week for half an hour, without equipment.
export const DEFAULT_COACH_FORM: CoachForm = {
  goal: 'build-muscle',
  level: 'beginner',
  daysPerWeek: 3,
  sessionMinutes: 30,
  equipment: 'none',
  limitations: ['none'],
  scope: 'routine'
}
