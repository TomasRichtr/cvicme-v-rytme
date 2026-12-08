import { eq } from 'drizzle-orm'
import { tag } from '~~/server/database/schema'
import { requireUser } from '~~/server/utils/auth'
import { db } from '~~/server/utils/db'

// The account's tags, for the builder to offer the ones already in use.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  return db.select({ id: tag.id, name: tag.name }).from(tag).where(eq(tag.userId, user.id)).orderBy(tag.name)
})
