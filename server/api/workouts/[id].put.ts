import { eq } from 'drizzle-orm'
import { workouts } from '~~/server/database/schema'
import { isProUser, requireUser } from '~~/server/utils/auth'
import { db } from '~~/server/utils/db'
import { setWorkoutTags } from '~~/server/utils/tags'
import { validateBody } from '~~/server/utils/validation'
import { findUserWorkout } from '~~/server/utils/workouts'
import { freeWorkoutPlanSchema, workoutPlanSchema } from '#shared/workout/schema'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const workout = await findUserWorkout(event, user.id)
  const isPro = await isProUser(user)
  const { tags, ...plan } = await validateBody(event, isPro ? workoutPlanSchema : freeWorkoutPlanSchema(workout))
  // The routine and its tags are saved together: a refused tag changes nothing.
  return db.transaction(async (tx) => {
    const [updated] = await tx.update(workouts).set(plan).where(eq(workouts.id, workout.id)).returning()
    const linked = await setWorkoutTags(tx, user.id, workout.id, tags, isPro)
    return updated && { ...updated, tags: linked }
  })
})
