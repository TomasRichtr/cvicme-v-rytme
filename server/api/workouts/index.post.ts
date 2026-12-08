import { workouts } from '~~/server/database/schema'
import { isProUser, requireUser } from '~~/server/utils/auth'
import { db } from '~~/server/utils/db'
import { validateBody } from '~~/server/utils/validation'
import { assertFreeWorkoutQuota } from '~~/server/utils/workouts'
import { freeWorkoutPlanSchema, workoutPlanSchema } from '#shared/workout/schema'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const isPro = await isProUser(user)
  if (!isPro) await assertFreeWorkoutQuota(user.id)
  const plan = await validateBody(event, isPro ? workoutPlanSchema : freeWorkoutPlanSchema())
  const [workout] = await db.insert(workouts).values({ ...plan, userId: user.id }).returning()
  return workout
})
