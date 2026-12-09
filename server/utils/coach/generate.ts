import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import { APICallError, generateText, jsonSchema, Output } from 'ai'
import type { ModelMessage } from 'ai'
import { createError, getCookie, getRequestHeader, type H3Event } from 'h3'
import { buildCoachPrompt } from '#shared/coach/prompt'
import { coachModelOutputJsonSchema, offeredExercises, parseCoachOutput } from '#shared/coach/plan'
import type { CoachPlan, PlanConstraints } from '#shared/coach/plan'
import type { CoachForm, CoachLocale } from '#shared/coach/schema'
import type { CustomExercise } from '#shared/workout/types'
import { loadCoachNotes } from './knowledge'

export type CoachGeneration = Readonly<{
  form: CoachForm
  locale: CoachLocale
  isPro: boolean
  // What the request allows before the plan's cap (`maxCoachRoutines`): one routine per training day for a program, and what a free account can still save.
  maxRoutines: number
  customExercises: readonly CustomExercise[]
}>

// One attempt rarely runs past 25 seconds; the second one is the retry of an answer that broke a rule.
const ATTEMPT_TIMEOUT_MS = 40_000
const MAX_REPORTED_PROBLEMS = 12
// The request header that swaps the model for a deterministic fake. Only the dev server reads it: a build compiles the branch away.
const MOCK_HEADER = 'x-coach-mock'
const REASONING_LEVELS = ['none', 'minimal', 'low', 'medium', 'high'] as const

// One error code for every way the Coach cannot deliver: 503 when no model is configured, 502 when it gave no valid answer.
export const coachUnavailable = (statusCode: 502 | 503): never => {
  throw createError({ statusCode, statusMessage: statusCode === 503 ? 'Coach not configured' : 'Coach unavailable', data: { code: 'coach_unavailable' } })
}

const isMockRequested = (event: H3Event): boolean => import.meta.dev && getRequestHeader(event, MOCK_HEADER) === '1'

const isConfigured = (event: H3Event): boolean => {
  const { apiKey, model } = useRuntimeConfig(event).coach
  return Boolean(apiKey && model)
}

// The Coach can run when a model is configured, or on the dev server when the fake is asked for.
export const isCoachAvailable = (event: H3Event): boolean => isConfigured(event) || isMockRequested(event)

// The interface language the visitor chose: the switcher's cookie, else the preference of their browser.
export const coachLocale = (event: H3Event): CoachLocale => {
  const preferred = getCookie(event, 'i18n_locale') ?? getRequestHeader(event, 'accept-language')?.split(',')[0]?.trim()
  return preferred?.toLowerCase().startsWith('cs') ? 'cs' : 'en'
}

const constraintsOf = (input: CoachGeneration): PlanConstraints => ({
  scope: input.form.scope,
  isPro: input.isPro,
  maxRoutines: input.maxRoutines,
  catalogKeys: offeredExercises(input.form.equipment).map(({ key }) => key),
  customExercises: input.customExercises
})

const correction = (problems: readonly string[]): string => [
  'Your answer did not pass validation:',
  ...problems.slice(0, MAX_REPORTED_PROBLEMS).map(problem => `- ${problem}`),
  '',
  'Answer again with a corrected object. Use only the offered catalogue keys and saved exercise names, each in its listed mode, and keep the limits for this plan.'
].join('\n')

// A provider's message may quote the request, so a failed call is named by its status; anything else is a fault of this
// app and is logged with its message.
const describeFailure = (error: unknown): string => {
  if (error instanceof APICallError) return `${error.name} (HTTP ${error.statusCode ?? 'none'})`
  return error instanceof Error ? `${error.name}: ${error.message.slice(0, 300)}` : 'UnknownError'
}

const fromModel = async (event: H3Event, input: CoachGeneration): Promise<CoachPlan> => {
  const { apiKey, baseUrl, model, reasoningEffort } = useRuntimeConfig(event).coach
  const provider = createOpenAICompatible({ name: 'coach', baseURL: baseUrl, apiKey, supportsStructuredOutputs: true })
  const output = Output.object({ schema: jsonSchema<unknown>(coachModelOutputJsonSchema), name: 'coach_plan', description: 'Workout routines built from the offered catalogue, and a short note to the user' })
  const reasoning = REASONING_LEVELS.find(level => level === reasoningEffort)
  const constraints = constraintsOf(input)
  const prompt = buildCoachPrompt({ ...input, notes: await loadCoachNotes(input.form) })
  // The stable text is the instruction; the conversation holds the request and, on a retry, the model's answer and what was wrong with it.
  const messages: ModelMessage[] = [{ role: 'user', content: prompt.user }]
  // Two attempts: a rule-breaking answer is handed back to the model with what is wrong, once.
  for (const attempt of [1, 2]) {
    try {
      const { output: raw } = await generateText({
        model: provider(model),
        instructions: prompt.system,
        messages,
        output,
        abortSignal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
        ...(reasoning ? { reasoning } : {})
      })
      const result = parseCoachOutput(raw, constraints)
      if (result.ok) return result.plan
      console.error(`[coach] attempt ${attempt} broke the rules: ${result.problems.join('; ')}`)
      messages.push({ role: 'assistant', content: JSON.stringify(raw) }, { role: 'user', content: correction(result.problems) })
    } catch (error) {
      console.error(`[coach] attempt ${attempt} failed: ${describeFailure(error)}`)
    }
  }
  return coachUnavailable(502)
}

// A plan that breaks no rule, or `coach_unavailable`. Callers check `isCoachAvailable` first.
export const generateCoachPlan = async (event: H3Event, input: CoachGeneration): Promise<CoachPlan> => {
  if (!isMockRequested(event)) return fromModel(event, input)
  const { fakeCoachOutput } = await import('./fake')
  const result = parseCoachOutput(fakeCoachOutput(input.form, input.isPro, input.maxRoutines, input.locale), constraintsOf(input))
  if (result.ok) return result.plan
  return coachUnavailable(502)
}
