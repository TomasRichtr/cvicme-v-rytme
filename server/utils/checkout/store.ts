import { eq, sql } from 'drizzle-orm'
import { checkoutOrder, user } from '../../database/schema'
import type { db } from '../db'
import type { OrderStore, RecordedOrder } from './order'

type Queries = Pick<typeof db, 'insert' | 'select' | 'update'>

export const orderStore = (tx: Queries): OrderStore => ({
  // False when this event, or another one for the same transaction, was recorded before.
  record: async ({ accountId, ...order }: RecordedOrder): Promise<boolean> => {
    const recorded = await tx.insert(checkoutOrder).values({ ...order, status: 'completed', ...(accountId ? { userId: accountId } : {}) }).onConflictDoNothing().returning({ id: checkoutOrder.id })
    return recorded.length === 1
  },
  accountId: async userId => (await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).limit(1))[0]?.id ?? null,
  // Addresses are compared without case: `user.email` is unique, but not necessarily stored in lower case.
  accountIdWithEmail: async email => (await tx.select({ id: user.id }).from(user).where(eq(sql`lower(${user.email})`, email)).limit(1))[0]?.id ?? null,
  grant: async (accountId, product): Promise<void> => {
    await tx.update(user).set(product === 'coach' ? { hasCoach: true } : { plan: 'pro' }).where(eq(user.id, accountId))
  }
})
