import { eq } from 'drizzle-orm'
import { workouts } from '~~/server/database/schema'
import { requireUser } from '~~/server/utils/auth'
import { db } from '~~/server/utils/db'
import { lockAccount, removeUnusedTags } from '~~/server/utils/tags'
import { findUserWorkout } from '~~/server/utils/workouts'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const workout = await findUserWorkout(event, user.id)
  // Its links go with the routine; so does a tag that no routine uses any more.
  await db.transaction(async (tx) => {
    await lockAccount(tx, user.id)
    await tx.delete(workouts).where(eq(workouts.id, workout.id))
    await removeUnusedTags(tx, user.id)
  })
  return null
})
