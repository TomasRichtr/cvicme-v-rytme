import { workouts } from '~~/server/database/schema'
import { isProUser, requireUser } from '~~/server/utils/auth'
import { db } from '~~/server/utils/db'
import { setWorkoutTags } from '~~/server/utils/tags'
import { validateBody } from '~~/server/utils/validation'
import { requireFreeWorkoutSlots } from '~~/server/utils/workouts'
import { freeWorkoutPlanSchema, workoutPlanSchema } from '#shared/workout/schema'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const isPro = await isProUser(user)
  if (!isPro) await requireFreeWorkoutSlots(user.id)
  const { tags, ...plan } = await validateBody(event, isPro ? workoutPlanSchema : freeWorkoutPlanSchema())
  // The routine and its tags are saved together: a refused tag leaves nothing behind.
  return db.transaction(async (tx) => {
    const [workout] = await tx.insert(workouts).values({ ...plan, userId: user.id }).returning()
    return workout && { ...workout, tags: await setWorkoutTags(tx, user.id, workout.id, tags, isPro) }
  })
})
