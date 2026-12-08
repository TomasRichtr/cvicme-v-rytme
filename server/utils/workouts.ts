import { and, eq } from 'drizzle-orm'
import { createError, type H3Event } from 'h3'
import { z } from 'zod'
import { workouts } from '../database/schema'
import { requireUser } from './auth'
import { db } from './db'
import { FREE_MAX_WORKOUTS } from '#shared/workout/schema'

export const findUserWorkout = async (event: H3Event, userId: string): Promise<typeof workouts.$inferSelect> => {
  const id = getRouterParam(event, 'id') ?? ''
  const [workout] = z.uuid().safeParse(id).success
    ? await db.select().from(workouts).where(and(eq(workouts.id, id), eq(workouts.userId, userId))).limit(1)
    : []
  if (!workout) throw createError({ statusCode: 404, statusMessage: 'Workout not found' })
  return workout
}

export const findOwnedWorkout = async (event: H3Event): Promise<typeof workouts.$inferSelect> => findUserWorkout(event, (await requireUser(event)).id)

export const assertFreeWorkoutQuota = async (userId: string): Promise<void> => {
  const saved = await db.$count(workouts, eq(workouts.userId, userId))
  if (saved >= FREE_MAX_WORKOUTS) throw createError({ statusCode: 403, statusMessage: 'Free plan limit reached', data: { code: 'workouts_limit' } })
}
