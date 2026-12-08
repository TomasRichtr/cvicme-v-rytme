import { createError } from 'h3'
import { customExercise } from '~~/server/database/schema'
import { requireUser } from '~~/server/utils/auth'
import { assertCustomExerciseQuota, customExerciseColumns } from '~~/server/utils/custom-exercises'
import { db } from '~~/server/utils/db'
import { validateBody } from '~~/server/utils/validation'
import { customExerciseSchema } from '#shared/workout/schema'

// Drizzle wraps the driver error, whose 23505 is Postgres' unique_violation on the (user, name) index.
const isUniqueViolation = (error: unknown): boolean => (error as { cause?: { code?: unknown } } | null)?.cause?.code === '23505'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const exercise = await validateBody(event, customExerciseSchema)
  await assertCustomExerciseQuota(user.id)
  try {
    const [created] = await db.insert(customExercise).values({ ...exercise, userId: user.id }).returning(customExerciseColumns)
    return created
  } catch (error) {
    if (isUniqueViolation(error)) throw createError({ statusCode: 409, statusMessage: 'Exercise already exists', data: { code: 'custom_exercise_exists' } })
    throw error
  }
})
