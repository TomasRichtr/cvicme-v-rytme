import { desc, eq } from 'drizzle-orm'
import { workouts } from '~~/server/database/schema'
import { requireUser } from '~~/server/utils/auth'
import { db } from '~~/server/utils/db'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  return db.select().from(workouts).where(eq(workouts.userId, user.id)).orderBy(desc(workouts.updatedAt))
})
