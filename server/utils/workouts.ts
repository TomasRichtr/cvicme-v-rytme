import { and, desc, eq } from 'drizzle-orm'
import { createError, type H3Event } from 'h3'
import { z } from 'zod'
import { workouts } from '../database/schema'
import { requireUser } from './auth'
import { db } from './db'
import { tagsOfWorkouts } from './tags'
import { FREE_MAX_WORKOUTS } from '#shared/workout/schema'
import type { WorkoutTag } from '#shared/workout/types'

type WorkoutWithTags = typeof workouts.$inferSelect & { tags: WorkoutTag[] }

export const findUserWorkout = async (event: H3Event, userId: string): Promise<typeof workouts.$inferSelect> => {
  const id = getRouterParam(event, 'id') ?? ''
  const [workout] = z.uuid().safeParse(id).success
    ? await db.select().from(workouts).where(and(eq(workouts.id, id), eq(workouts.userId, userId))).limit(1)
    : []
  if (!workout) throw createError({ statusCode: 404, statusMessage: 'Workout not found' })
  return workout
}

// A link row names its routine; the routine answers with the tag alone.
const toTags = (links: { id: string, name: string }[]): WorkoutTag[] => links.map(({ id, name }) => ({ id, name }))

export const listUserWorkouts = async (userId: string): Promise<WorkoutWithTags[]> => {
  const rows = await db.select().from(workouts).where(eq(workouts.userId, userId)).orderBy(desc(workouts.updatedAt))
  const links = await tagsOfWorkouts(db, rows.map(({ id }) => id))
  return rows.map(workout => ({ ...workout, tags: toTags(links.filter(({ workoutId }) => workoutId === workout.id)) }))
}

export const findOwnedWorkout = async (event: H3Event): Promise<WorkoutWithTags> => {
  const user = await requireUser(event)
  const workout = await findUserWorkout(event, user.id)
  return { ...workout, tags: toTags(await tagsOfWorkouts(db, [workout.id])) }
}

export const requireFreeWorkoutSlots = async (userId: string): Promise<number> => {
  const saved = await db.$count(workouts, eq(workouts.userId, userId))
  const remaining = FREE_MAX_WORKOUTS - saved
  if (remaining <= 0) throw createError({ statusCode: 403, statusMessage: 'Free plan limit reached', data: { code: 'workouts_limit' } })
  return remaining
}
