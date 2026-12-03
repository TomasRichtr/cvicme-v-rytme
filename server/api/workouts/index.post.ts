import { workouts } from '~~/server/database/schema'
import { requireUser } from '~~/server/utils/auth'
import { db } from '~~/server/utils/db'
import { validateBody } from '~~/server/utils/validation'
import { workoutPlanSchema } from '#shared/workout/schema'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const plan = await validateBody(event, workoutPlanSchema)
  const [workout] = await db.insert(workouts).values({ ...plan, userId: user.id }).returning()
  return workout
})
