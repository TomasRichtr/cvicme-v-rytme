import { and, eq, inArray, notExists, sql } from 'drizzle-orm'
import { createError } from 'h3'
import { tag, user, workoutTag } from '../database/schema'
import { FREE_MAX_TAGS, MAX_TAGS } from '#shared/workout/schema'
import type { db } from './db'

// The pool itself or a transaction: a routine and its tags are saved together or not at all.
type Queries = Pick<typeof db, '$count' | 'delete' | 'insert' | 'select'>
type TagRecord = { id: string, name: string }

const tagColumns = { id: tag.id, name: tag.name }
const lowerName = sql`lower(${tag.name})`

// One save per account at a time, so each one counts tags and cleans up after every save before it.
// `no key update` and not `update`: a routine saved just before shares the account's key, and neither lock may wait for the other.
export const lockAccount = async (queries: Queries, userId: string): Promise<void> => {
  await queries.select({ id: user.id }).from(user).where(eq(user.id, userId)).for('no key update')
}

// Every tag linked to any of the routines, each row naming its routine.
export const tagsOfWorkouts = async (queries: Queries, workoutIds: readonly string[]): Promise<(TagRecord & { workoutId: string })[]> => {
  if (workoutIds.length === 0) return []
  return queries.select({ workoutId: workoutTag.workoutId, ...tagColumns }).from(workoutTag).innerJoin(tag, eq(workoutTag.tagId, tag.id))
    .where(inArray(workoutTag.workoutId, workoutIds)).orderBy(tag.name)
}

// The account's tags among the names, whatever their case.
const findTags = async (queries: Queries, userId: string, names: readonly string[]): Promise<TagRecord[]> => {
  if (names.length === 0) return []
  const lowered = sql.join(names.map(name => sql`lower(${name})`), sql`, `)
  return queries.select(tagColumns).from(tag).where(and(eq(tag.userId, userId), sql`${lowerName} in (${lowered})`)).orderBy(tag.name)
}

// A tag lives as long as a routine of the account uses it.
export const removeUnusedTags = async (queries: Queries, userId: string): Promise<void> => {
  const linked = queries.select({ id: workoutTag.tagId }).from(workoutTag).where(eq(workoutTag.tagId, tag.id))
  await queries.delete(tag).where(and(eq(tag.userId, userId), notExists(linked)))
}

// A name creates the account's tag on first use; later spellings of it share that tag, whatever their case.
export const setWorkoutTags = async (queries: Queries, userId: string, workoutId: string, names: readonly string[], isPro: boolean): Promise<TagRecord[]> => {
  await lockAccount(queries, userId)
  // Without a target the insert steps back from any unique index, the one on the lower-cased name included.
  if (names.length > 0) await queries.insert(tag).values(names.map(name => ({ userId, name }))).onConflictDoNothing()
  const tags = await findTags(queries, userId, names)
  await queries.delete(workoutTag).where(eq(workoutTag.workoutId, workoutId))
  if (tags.length > 0) await queries.insert(workoutTag).values(tags.map(({ id }) => ({ workoutId, tagId: id })))
  await removeUnusedTags(queries, userId)
  // Free accounts keep 10 tags, Pro 50. Counted once the routine's former tags are gone, so trading one for another is fine.
  const used = await queries.$count(tag, eq(tag.userId, userId))
  if (used > (isPro ? MAX_TAGS : FREE_MAX_TAGS)) throw createError({ statusCode: 403, statusMessage: 'Tag limit reached', data: { code: isPro ? 'tags_limit_pro' : 'tags_limit' } })
  return tags
}
