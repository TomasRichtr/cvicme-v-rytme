import { eq } from 'drizzle-orm'
import { workouts } from '~~/server/database/schema'
import { db } from '~~/server/utils/db'
import { findOwnedWorkout } from '~~/server/utils/workouts'

export default defineEventHandler(async (event) => {
  const workout = await findOwnedWorkout(event)
  await db.delete(workouts).where(eq(workouts.id, workout.id))
  return null
})
