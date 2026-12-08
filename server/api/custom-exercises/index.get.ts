import { eq } from 'drizzle-orm'
import { customExercise } from '~~/server/database/schema'
import { requireUser } from '~~/server/utils/auth'
import { customExerciseColumns } from '~~/server/utils/custom-exercises'
import { db } from '~~/server/utils/db'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  return db.select(customExerciseColumns).from(customExercise).where(eq(customExercise.userId, user.id)).orderBy(customExercise.name)
})
