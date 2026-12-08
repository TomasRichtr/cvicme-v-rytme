import { eq } from 'drizzle-orm'
import { createError } from 'h3'
import { customExercise } from '../database/schema'
import { db } from './db'
import { MAX_CUSTOM_EXERCISES } from '#shared/workout/schema'
import type { CustomExercise } from '#shared/workout/types'

export const customExerciseColumns = { id: customExercise.id, name: customExercise.name, mode: customExercise.mode }

// An account's saved exercises by name, without the columns that stay in the database.
export const listCustomExercises = (userId: string): Promise<CustomExercise[]> => {
  return db.select(customExerciseColumns).from(customExercise).where(eq(customExercise.userId, userId)).orderBy(customExercise.name)
}

export const assertCustomExerciseQuota = async (userId: string): Promise<void> => {
  const saved = await db.$count(customExercise, eq(customExercise.userId, userId))
  if (saved >= MAX_CUSTOM_EXERCISES) throw createError({ statusCode: 400, statusMessage: 'Custom exercise limit reached', data: { code: 'custom_exercise_limit' } })
}
