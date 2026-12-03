import { and, eq } from 'drizzle-orm'
import { createError, type H3Event } from 'h3'
import { z } from 'zod'
import { workouts } from '../database/schema'
import { requireUser } from './auth'
import { db } from './db'

export const findOwnedWorkout = async (event: H3Event): Promise<typeof workouts.$inferSelect> => {
  const user = await requireUser(event)
  const id = getRouterParam(event, 'id') ?? ''
  const [workout] = z.uuid().safeParse(id).success
    ? await db.select().from(workouts).where(and(eq(workouts.id, id), eq(workouts.userId, user.id))).limit(1)
    : []
  if (!workout) throw createError({ statusCode: 404, statusMessage: 'Workout not found' })
  return workout
}
