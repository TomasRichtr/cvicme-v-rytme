import { and, eq, sql } from 'drizzle-orm'
import { createError } from 'h3'
import { coachPrompt } from '../../database/schema'
import { FREE_COACH_PROMPTS_PER_WEEK } from '#shared/coach/schema'
import { db } from '../db'
import { lockAccount } from '../tags'

type Counter = Pick<typeof db, '$count'>

// The last seven days, counted back on the database clock.
const isInWeek = sql`${coachPrompt.createdAt} > now() - interval '7 days'`

const countOfWeek = (queries: Counter, userId: string): Promise<number> => queries.$count(coachPrompt, and(eq(coachPrompt.userId, userId), isInWeek))

export const countWeeklyPrompts = (userId: string): Promise<number> => countOfWeek(db, userId)

// Pro has no cap. A free account reserves one of its weekly prompts before the model runs, under the account lock so
// that parallel requests cannot overshoot, and gives it back when the generation fails: only plans the user receives count.
export const reservePrompt = async (userId: string, isPro: boolean): Promise<string | null> => {
  if (isPro) return null
  return db.transaction(async (tx) => {
    await lockAccount(tx, userId)
    if (await countOfWeek(tx, userId) >= FREE_COACH_PROMPTS_PER_WEEK) throw createError({ statusCode: 403, statusMessage: 'Coach limit reached', data: { code: 'coach_limit' } })
    const [prompt] = await tx.insert(coachPrompt).values({ userId }).returning({ id: coachPrompt.id })
    return prompt?.id ?? null
  })
}

export const releasePrompt = async (id: string | null): Promise<void> => {
  if (id) await db.delete(coachPrompt).where(eq(coachPrompt.id, id))
}
