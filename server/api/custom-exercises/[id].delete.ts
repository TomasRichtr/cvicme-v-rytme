import { and, eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { z } from 'zod'
import { customExercise } from '~~/server/database/schema'
import { requireUser } from '~~/server/utils/auth'
import { db } from '~~/server/utils/db'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = getRouterParam(event, 'id') ?? ''
  const deleted = z.uuid().safeParse(id).success
    ? await db.delete(customExercise).where(and(eq(customExercise.id, id), eq(customExercise.userId, user.id))).returning({ id: customExercise.id })
    : []
  if (deleted.length === 0) throw createError({ statusCode: 404, statusMessage: 'Exercise not found' })
  return null
})
