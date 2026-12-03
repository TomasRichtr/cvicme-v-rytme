import { and, eq } from 'drizzle-orm'
import { workoutSessions, workouts } from '~~/server/database/schema'
import { requireUser } from '~~/server/utils/auth'
import { db } from '~~/server/utils/db'
import { validateBody } from '~~/server/utils/validation'
import { workoutSessionSchema } from '#shared/workout/schema'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const session = await validateBody(event, workoutSessionSchema)
  const [owned] = session.workoutId
    ? await db.select({ id: workouts.id }).from(workouts).where(and(eq(workouts.id, session.workoutId), eq(workouts.userId, user.id))).limit(1)
    : []
  const [record] = await db.insert(workoutSessions).values({
    workoutId: owned?.id ?? null,
    userId: user.id,
    workoutName: session.workoutName,
    startedAt: new Date(session.startedAt),
    finishedAt: session.finishedAt === null ? null : new Date(session.finishedAt),
    completedRounds: session.completedRounds
  }).returning()
  return record ?? null
})
