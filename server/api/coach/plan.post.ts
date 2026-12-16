import { accountAccess, requireUser } from '~~/server/utils/auth'
import { coachLocale, coachUnavailable, generateCoachPlan } from '~~/server/utils/coach/generate'
import { isCoachAvailable } from '~~/server/utils/coach/availability'
import { releasePrompt, reservePrompt } from '~~/server/utils/coach/prompts'
import { listCustomExercises } from '~~/server/utils/custom-exercises'
import { validateBody } from '~~/server/utils/validation'
import { requireFreeWorkoutSlots } from '~~/server/utils/workouts'
import { maxCoachRoutines } from '#shared/coach/plan'
import { coachFormSchema } from '#shared/coach/schema'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const form = await validateBody(event, coachFormSchema)
  if (!isCoachAvailable(event)) coachUnavailable(503)
  const { isPro, hasCoach } = await accountAccess(user)
  // One routine per training day for a program; a single routine is bound by the plan's cap alone.
  let maxRoutines = form.scope === 'plan' ? form.daysPerWeek : maxCoachRoutines(isPro)
  // A free account needs a routine slot before the model runs: a plan it cannot save is not worth one of its weekly prompts.
  if (!isPro) {
    maxRoutines = Math.min(maxRoutines, await requireFreeWorkoutSlots(user.id))
  }
  const promptId = await reservePrompt(user.id, hasCoach)
  try {
    return await generateCoachPlan(event, { form, locale: coachLocale(event), isPro, maxRoutines, customExercises: await listCustomExercises(user.id) })
  } catch (error) {
    await releasePrompt(promptId)
    throw error
  }
})
