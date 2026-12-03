import { eq } from 'drizzle-orm'
import { workouts } from '~~/server/database/schema'
import { db } from '~~/server/utils/db'
import { validateBody } from '~~/server/utils/validation'
import { findOwnedWorkout } from '~~/server/utils/workouts'
import { workoutPlanSchema } from '#shared/workout/schema'

export default defineEventHandler(async (event) => {
  const workout = await findOwnedWorkout(event)
  const plan = await validateBody(event, workoutPlanSchema)
  const [updated] = await db.update(workouts).set(plan).where(eq(workouts.id, workout.id)).returning()
  return updated
})
