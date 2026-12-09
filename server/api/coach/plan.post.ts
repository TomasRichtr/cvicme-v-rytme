import { eq } from 'drizzle-orm'
import { workouts } from '~~/server/database/schema'
import { isProUser, requireUser } from '~~/server/utils/auth'
import { coachLocale, coachUnavailable, generateCoachPlan, isCoachAvailable } from '~~/server/utils/coach/generate'
import { releasePrompt, reservePrompt } from '~~/server/utils/coach/prompts'
import { listCustomExercises } from '~~/server/utils/custom-exercises'
import { db } from '~~/server/utils/db'
import { validateBody } from '~~/server/utils/validation'
import { assertFreeWorkoutQuota } from '~~/server/utils/workouts'
import { maxCoachRoutines } from '#shared/coach/plan'
import { coachFormSchema } from '#shared/coach/schema'
import { FREE_MAX_WORKOUTS } from '#shared/workout/schema'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const form = await validateBody(event, coachFormSchema)
  if (!isCoachAvailable(event)) coachUnavailable(503)
  const isPro = await isProUser(user)
  // One routine per training day for a program; a single routine is bound by the plan's cap alone.
  let maxRoutines = form.scope === 'plan' ? form.daysPerWeek : maxCoachRoutines(isPro)
  // A free account needs a routine slot before the model runs: a plan it cannot save is not worth one of its weekly prompts.
  if (!isPro) {
    await assertFreeWorkoutQuota(user.id)
    const saved = await db.$count(workouts, eq(workouts.userId, user.id))
    maxRoutines = Math.min(maxRoutines, Math.max(1, FREE_MAX_WORKOUTS - saved))
  }
  const promptId = await reservePrompt(user.id, isPro)
  try {
    return await generateCoachPlan(event, { form, locale: coachLocale(event), isPro, maxRoutines, customExercises: await listCustomExercises(user.id) })
  } catch (error) {
    // Nothing was delivered, so the reservation goes back.
    await releasePrompt(promptId)
    throw error
  }
})
