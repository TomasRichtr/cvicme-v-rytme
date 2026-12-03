import { desc, eq } from 'drizzle-orm'
import { workoutSessions } from '~~/server/database/schema'
import { requireUser } from '~~/server/utils/auth'
import { db } from '~~/server/utils/db'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  return db.select().from(workoutSessions).where(eq(workoutSessions.userId, user.id)).orderBy(desc(workoutSessions.startedAt)).limit(100)
})
