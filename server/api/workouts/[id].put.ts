import { eq } from 'drizzle-orm'
import { workouts } from '~~/server/database/schema'
import { isProUser, requireUser } from '~~/server/utils/auth'
import { db } from '~~/server/utils/db'
import { validateBody } from '~~/server/utils/validation'
import { findUserWorkout } from '~~/server/utils/workouts'
import { freeWorkoutPlanSchema, workoutPlanSchema } from '#shared/workout/schema'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const workout = await findUserWorkout(event, user.id)
  const isPro = await isProUser(user)
  const plan = await validateBody(event, isPro ? workoutPlanSchema : freeWorkoutPlanSchema(workout))
  const [updated] = await db.update(workouts).set(plan).where(eq(workouts.id, workout.id)).returning()
  return updated
})
