import { eq } from 'drizzle-orm'
import { createError } from 'h3'
import { customExercise } from '../database/schema'
import { db } from './db'
import { MAX_CUSTOM_EXERCISES } from '#shared/workout/schema'

export const customExerciseColumns = { id: customExercise.id, name: customExercise.name, mode: customExercise.mode }

export const assertCustomExerciseQuota = async (userId: string): Promise<void> => {
  const saved = await db.$count(customExercise, eq(customExercise.userId, userId))
  if (saved >= MAX_CUSTOM_EXERCISES) throw createError({ statusCode: 400, statusMessage: 'Custom exercise limit reached', data: { code: 'custom_exercise_limit' } })
}
